import { InjectQueue } from '@nestjs/bullmq';
import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Queue } from 'bullmq';
import { BulkUploadAuditLogService } from 'src/api/bulk-upload-audit/bulk-upload-audit-log/bulk-upload-audit-log.service';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { ExcelRowAuditLogErrorDto } from 'src/common/dto/validated-excel-result.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { DataSource } from 'typeorm';
import { FieldDropDownOptionsBulkUploadRowDto } from '../dto/field-dropdown-options-bulk-upload.dto';
import { FieldOptionEntity } from '../entites/field-option.entity';
import { FieldEntity } from '../entites/field.entity';

@Injectable()
export class FieldBulkUploadService {
  private readonly logger = new Logger(FieldBulkUploadService.name);

  constructor(
    private readonly bulkUploadAuditLogService: BulkUploadAuditLogService,
    @InjectQueue('bulk-upload-field-options')
    private readonly fieldQueue: Queue,
  ) {}

  async bulkUploadFieldDropdownOptions(
    tenantConnection: DataSource,
    tenantSchema: string,
    validRows: FieldDropDownOptionsBulkUploadRowDto[],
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

      await this.fieldQueue.add(
        'bulk-form-field-upsert',
        {
          tenantSchema,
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

  async processBulkFieldDropdownOptionRows(
    tenantConnection: DataSource,
    rows: FieldDropDownOptionsBulkUploadRowDto[],
    user: MinimalUserDto,
  ): Promise<void> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    const failedAuditLogs: ExcelRowAuditLogErrorDto[] = [];

    try {
      const fieldRepository = queryRunner.manager.getRepository(FieldEntity);
      const fieldOptionsRepository =
        queryRunner.manager.getRepository(FieldOptionEntity);

      for (const row of rows) {
        const { master_name, field_name, action, rowNumber, ...rest } = row;

        try {
          const existingField = await fieldRepository.findOne({
            where: { name: field_name },
            select: ['id'],
          });

          if (!existingField) {
            failedAuditLogs.push({
              entityType: master_name || 'FieldOption',
              rowNumber: rowNumber ?? -1,
              // rowData: row,
              errorMessage: `Field "${field_name}" does not exist.`,
            });
            continue;
          }

          const existingOption = await fieldOptionsRepository.findOne({
            where: { name: rest.option, field: { id: existingField.id } },
            select: ['id'],
          });

          if (action === 'CREATE') {
            if (existingOption) {
              failedAuditLogs.push({
                entityType: master_name || 'FieldOption',
                rowNumber: rowNumber ?? -1,
                // rowData: row,
                errorMessage: `Option "${rest.option}" already exists for field "${field_name}".`,
              });
              continue;
            }

            await fieldOptionsRepository.insert({
              name: rest.option,
              field: { id: existingField.id },
              created: { id: user.id },
            });
          } else if (action === 'UPDATE') {
            if (!existingField) {
              throw new NotFoundException(
                `Field "${field_name}" does not exist, so couldnt be updated`,
              );
            }
            const oldOption = await fieldOptionsRepository.findOne({
              where: { name: rest.old_option },
              select: ['id'],
            });
            await fieldOptionsRepository
              .createQueryBuilder()
              .update()
              .set({
                name: rest.option,
                updated: { id: user.id },
              })
              .where('id = :id AND field_id = :fieldId', {
                id: oldOption.id,
                fieldId: existingField.id,
              })
              .execute();
            // await fieldOptionsRepository.update(
            //   { id: oldOption.id, field: { id: existingField.id } },
            //   {
            //     name: rest.option,
            //     updated: { id: user.id },
            //   },
            // );
          } else {
            failedAuditLogs.push({
              entityType: master_name || 'FieldOption',
              rowNumber: rowNumber ?? -1,
              // rowData: row,
              errorMessage: `Invalid action type "${action}".`,
            });
          }
        } catch (err) {
          // Capture specific row failure for auditing
          failedAuditLogs.push({
            entityType: master_name || 'Unknown',
            rowNumber: rowNumber || -1,
            // rowData: row,
            errorMessage: err.message || 'Unknown error',
          });
        }
      }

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
      logError(
        'Bulk form field dropdown options upsert from queue failed',
        this.logger,
        error,
      );
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Bulk form field dropdown options operation failed.',
          );
    } finally {
      await queryRunner.release();
    }
  }
}
