import { DataSource, In } from 'typeorm';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { FormFieldEntity } from './entites/form-field.entity';
import { Uuid } from 'src/common/types/common.type';
import { plainToInstance } from 'class-transformer';
import { FormFieldDto } from './dto/form-field.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { FormFieldPermissionService } from '../form-field-permission/form-field-permission.service';
import { FormFieldQueryOptionsDto } from './dto/form-field-query-options.dto';
import { FormFieldDropDownDto } from './dto/form-field-drop-down.dto';
import { FormFieldBulkUploadRowDto } from './dto/form-field-bulk-upload.dto';
import { ExcelRowAuditLogErrorDto } from 'src/common/dto/validated-excel-result.dto';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bullmq';
import { FormFieldPermissionEntity } from '../form-field-permission/entities/form-field-permission.entity';
import {
  FieldPermissionType,
  FieldType,
} from 'src/constants/enums/form-fields.enum';
import { BulkUploadAuditLogService } from 'src/api/bulk-upload-audit/bulk-upload-audit-log/bulk-upload-audit-log.service';
import { FieldEntity } from 'src/api/forms-and-fields/fields/entites/field.entity';
import { GroupEntity } from 'src/api/teams/groups/entities/group.entity';
import { validationRulesList } from './json/validation-rules.json';

@Injectable()
export class FormFieldService {
  private readonly logger = new Logger(FormFieldService.name);
  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    @InjectQueue('formfield-bulk-upload-queue')
    private readonly formFieldQueue: Queue,
    private readonly bulkUploadAuditLogService: BulkUploadAuditLogService,
  ) {}

  async bulkUpsertFormField(
    tenantConnection: DataSource,
    tenantSchema: string,
    pageId: Uuid,
    validRows: FormFieldBulkUploadRowDto[],
    invalidRows: ExcelRowAuditLogErrorDto[],
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      if (invalidRows.length) {
        await this.bulkUploadAuditLogService.log(
          tenantConnection,
          invalidRows,
          user,
        );
      }

      if (validRows.length === 0) {
        throw new BadRequestException('No Valid Rows');
      }

      await this.formFieldQueue.add(
        'bulk-form-field-upsert',
        {
          tenantSchema,
          pageId,
          rows: validRows,
          user,
        },
        {
          attempts: 5, // retry up to 5 times
          backoff: {
            type: 'exponential',
            delay: 1000, // start with 1s
          },
          removeOnComplete: true,
          removeOnFail: false, // keep for investigation
        },
      );

      return {
        message: `Bulk upload initiated. Valid rows queued: ${validRows.length}, Errors: ${invalidRows.length}`,
      };
    } catch (error) {
      logError('Failed to queue bulk form field upload', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to queue bulk form field upload. Please try again.',
          );
    }
  }

  async processBulkFormFieldRows(
    tenantConnection: DataSource,
    pageId: Uuid,
    rows: FormFieldBulkUploadRowDto[],
    user: MinimalUserDto,
  ): Promise<void> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    const failedAuditLogs: ExcelRowAuditLogErrorDto[] = [];

    try {
      const formFieldRepository =
        queryRunner.manager.getRepository(FormFieldEntity);
      const fieldRepository = queryRunner.manager.getRepository(FieldEntity);
      const groupRepository = queryRunner.manager.getRepository(GroupEntity);
      const formFieldPermissionRepository = queryRunner.manager.getRepository(
        FormFieldPermissionEntity,
      );

      let currentSequenceOrder = Number(
        (
          await formFieldRepository
            .createQueryBuilder('ff')
            .select('MAX(ff.sequence_order)', 'max')
            .getRawOne()
        )?.max ?? 0,
      );

      const rowTasks = rows.map(async (row) => {
        const rowErrors: string[] = [];
        const {
          master_name,
          field_name,
          view_access,
          edit_access,
          action,
          mandatory,
          type,
          rowNumber,
          ...rest
        } = row;

        try {
          const [field, viewAccessGroups, editAccessGroups] = await Promise.all(
            [
              fieldRepository.findOne({
                where: { name: field_name },
                select: ['id'],
              }),
              groupRepository.find({
                where: { name: In(view_access || []) },
                select: ['id'],
              }),
              groupRepository.find({
                where: { name: In(edit_access || []) },
                select: ['id'],
              }),
            ],
          );

          if (!viewAccessGroups?.length)
            rowErrors.push(
              `Invalid view access group(s): ${view_access?.join(', ') || 'N/A'}`,
            );
          if (!editAccessGroups?.length)
            rowErrors.push(
              `Invalid edit access group(s): ${edit_access?.join(', ') || 'N/A'}`,
            );
          if (!Object.values(FieldType).includes(type as FieldType))
            rowErrors.push(`Invalid field type: "${type}"`);

          if (rowErrors.length) throw new Error(rowErrors.join(', '));

          // Field creation if missing
          let fieldId: Uuid = field?.id;

          if (!fieldId) {
            const insertResult = await fieldRepository.insert({
              name: field_name,
              type,
              created: { id: user.id },
            });
            fieldId = insertResult.identifiers[0]?.id;
          }

          const formFieldPayload = {
            page: { id: pageId },
            name: rest.label,
            sequence_order: ++currentSequenceOrder,
            validation_rules: { mandatory: mandatory ?? false },
            field: { id: fieldId },
            created: { id: user.id },
          };

          const existingFormField = await formFieldRepository.findOne({
            where: { name: rest.label, page: { id: pageId } },
            select: ['id'],
          });

          let formFieldId: Uuid;
          if (action === 'CREATE') {
            if (existingFormField) {
              throw new BadRequestException(
                `FormField "${rest.label}" already exists.`,
              );
            }

            const insertResult =
              await formFieldRepository.insert(formFieldPayload);

            formFieldId = insertResult.identifiers[0]?.id;
          } else if (action === 'UPDATE') {
            if (!existingFormField) {
              throw new NotFoundException(
                `FormField "${rest.label}" does not exist for update.`,
              );
            }
            await formFieldRepository.update(
              { id: existingFormField.id },
              {
                ...formFieldPayload,
                updated: { id: user.id },
              },
            );
            formFieldId = existingFormField.id;
          } else {
            throw new BadRequestException(
              `Unsupported action type "${action}".`,
            );
          }

          // Permissions
          await formFieldPermissionRepository.delete({
            formField: { id: formFieldId },
          });

          const permissionEntities = [
            ...viewAccessGroups.map((g) => ({
              formField: { id: formFieldId },
              group: { id: g.id },
              permission: FieldPermissionType.VIEW,
            })),
            ...editAccessGroups.map((g) => ({
              formField: { id: formFieldId },
              group: { id: g.id },
              permission: FieldPermissionType.EDIT,
            })),
          ];

          await formFieldPermissionRepository.insert(permissionEntities);
        } catch (err) {
          // Capture specific row failure for auditing
          failedAuditLogs.push({
            entityType: master_name || 'Unknown',
            rowNumber: rowNumber || -1,
            // rowData: row,
            errorMessage: err.message || 'Unknown error',
          });
        }
      });

      await Promise.all(rowTasks);

      await queryRunner.commitTransaction();

      // Save audit logs if any rows failed
      if (failedAuditLogs.length > 0) {
        await this.bulkUploadAuditLogService.log(
          tenantConnection,
          failedAuditLogs,
          user,
        );
      }
    } catch (error) {
      await queryRunner.rollbackTransaction();

      // Log pending errors even on general failure
      if (failedAuditLogs.length > 0) {
        await this.bulkUploadAuditLogService.log(
          tenantConnection,
          failedAuditLogs,
          user,
        );
      }

      logError('Bulk form field upsert from queue failed', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Bulk form field operation failed.');
    } finally {
      await queryRunner.release();
    }
  }

  async getById(
    tenantConnection: DataSource,
    id: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const formRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        FormFieldEntity,
      );

      const formField = await formRepository
        .createQueryBuilder('form_field')
        .leftJoinAndSelect('form_field.field', 'field')
        .leftJoinAndSelect('form_field.created', 'created')
        .leftJoinAndSelect('form_field.updated', 'updated')
        .where('form_field.id = :id', { id })
        .select([
          'form_field',
          'field.name',
          'field.type',
          'created.id',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.id',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
        ])
        .getOne();

      if (!formField) throw new NotFoundException('Form does not exist');
      return {
        data: plainToInstance(FormFieldDto, formField, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      logError(`Error retrieving formfield ${id}`, this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            `Failed to retrieve formfield :  ${error.message}`,
          );
    }
  }

  async deleteFormField(
    tenantConnection: DataSource,
    fieldId: Uuid,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      //Get the sequence_order of the field to be deleted
      const fieldToDelete = await queryRunner.manager
        .getRepository(FormFieldEntity)
        .createQueryBuilder('formField')
        .leftJoinAndSelect('formField.page', 'page')
        .where('formField.id = :fieldId', { fieldId })
        .select([
          'page.id AS page_id',
          'formField.id as id',
          'formField.sequence_order as sequence_order',
        ])
        .getRawOne();

      if (!fieldToDelete)
        throw new NotFoundException(`Field with ID ${fieldId} does not exists`);

      const orderToDelete = fieldToDelete.sequence_order;

      // Delete the field
      await queryRunner.manager
        .createQueryBuilder()
        .delete()
        .from(FormFieldEntity)
        .where('id = :fieldId', { fieldId })
        .execute();

      // Reorder the fields after deletion
      await queryRunner.manager
        .createQueryBuilder()
        .update(FormFieldEntity)
        .set({ sequence_order: () => `"sequence_order" - 1` })
        .where('page_id = :pageID AND sequence_order > :orderToDelete', {
          pageID: fieldToDelete.page_id,
          orderToDelete,
        })
        .execute();

      await queryRunner.commitTransaction();

      return {
        message: 'Field Deleted Successfully',
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError(`Error deleting FormField`, this.logger, error);
      throw new InternalServerErrorException(
        `Failed to delete field :  ${error.message}`,
      );
    } finally {
      await queryRunner.release();
    }
  }

  async getFormFieldsByFormId(
    tenantConnection: DataSource,
    formId: Uuid,
    queryParam: FormFieldQueryOptionsDto,
  ): Promise<CommonResponseDto> {
    try {
      const formFieldRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        FormFieldEntity,
      );
      const query = await formFieldRepository
        .createQueryBuilder('formField')
        .leftJoinAndSelect('formField.field', 'field')
        .leftJoinAndSelect('formField.page', 'page')
        .leftJoinAndSelect('page.form', 'form')
        .select([
          'formField.id',
          'formField.name',
          'formField.sequence_order',
          'field.id',
          'field.name',
          'field.type',
        ])
        .where('form.id = :id', { id: formId });

      if (queryParam.fieldType) {
        query.andWhere('field.type = :type', {
          type: queryParam.fieldType,
        });
      }
      const formFields = await query
        .orderBy('formField.sequence_order', 'ASC')
        .getMany();

      return {
        data: plainToInstance(FormFieldDropDownDto, formFields, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      this.logger.error('Error fetching form fields by form id', error);
      throw new InternalServerErrorException(
        'Failed to fetch form fields by form id',
      );
    }
  }

  async getFormFieldTypes(): Promise<CommonResponseDto> {
    try {
      return {
        data: Object.values(FieldType),
      };
    } catch (error) {
      logError('Error retreiving User Level Roles', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to retreive User Level Roles',
      );
    }
  }

  async getValidationRules(): Promise<CommonResponseDto> {
    try {
      return { data: validationRulesList };
    } catch (error) {
      logError('Error retreiving Validation Rules', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to retreive Validation Rules',
      );
    }
  }
}
