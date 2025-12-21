import {
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CommonReorderDto } from 'src/common/dto/common-reorder.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { DataSource } from 'typeorm';
import { CreateFormFieldDto } from '../dto/create-form-field.dto';
import { FormFieldEntity } from '../entites/form-field.entity';
import { Uuid } from 'src/common/types/common.type';
import { UpdateFormFieldDto } from '../dto/update-form-field.dto';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { FormFieldPermissionService } from '../../form-field-permission/form-field-permission.service';

@Injectable()
export class FormFieldWriteService {
  private readonly logger = new Logger(FormFieldWriteService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    private readonly formFieldPermissionService: FormFieldPermissionService,
  ) {}

  async createFormField(
    tenantConnection: DataSource,
    user: MinimalUserDto,
    createformFieldData: CreateFormFieldDto,
  ): Promise<CommonResponseDto> {
    const pageId: Uuid = createformFieldData.page_id;
    const newOrder = createformFieldData.sequence_order;

    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const formFieldRepository =
        queryRunner.manager.getRepository(FormFieldEntity);

      await tenantConnection
        .createQueryBuilder()
        .update(FormFieldEntity)
        .set({ sequence_order: () => `"sequence_order" + 1` })
        .where('page_id = :pageId AND sequence_order >= :newOrder', {
          pageId,
          newOrder,
        })
        .execute();

      const createdFormField = await formFieldRepository.insert({
        ...createformFieldData,
        page: { id: pageId },
        field: createformFieldData.field_id
          ? {
              id: createformFieldData.field_id,
            }
          : null,
        created: { id: user.id },
      });

      const formFieldId = createdFormField.identifiers[0].id;

      await this.formFieldPermissionService.createPermissions(
        queryRunner.manager,
        formFieldId,
      );

      await queryRunner.commitTransaction();

      return {
        message: 'Field added to form successfully',
        formFieldId: formFieldId,
      };
    } catch (error) {
      logError(`Error adding FormField`, this.logger, error);
      if (error.code === '23505' && error.detail.includes('name')) {
        throw new ConflictException(
          'A form field with this name already exists.Please choose a different name.',
        );
      }
      throw new InternalServerErrorException(`Failed to add field to form`);
    } finally {
      await queryRunner.release();
    }
  }

  async reorderFieldsInForm(
    tenantConnection: DataSource,
    reorderedField: CommonReorderDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    // Reorder fields
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const currentField = await queryRunner.manager
        .getRepository(FormFieldEntity)
        .createQueryBuilder('formField')
        .leftJoinAndSelect('formField.page', 'page')
        .where('formField.id = :id', { id: reorderedField.id })
        .select([
          'page.id AS page_id',
          'formField.id as id',
          'formField.sequence_order as sequence_order',
        ])
        .getRawOne();

      if (!currentField)
        throw new NotFoundException(
          `Form Field with ID ${reorderedField.id} does not exists`,
        );

      const currentOrder = currentField.sequence_order;

      await queryRunner.manager
        .createQueryBuilder()
        .update(FormFieldEntity)
        .set({ sequence_order: -1 }) // neutral value
        .where('id = :id', { id: reorderedField.id })
        .execute();

      //Update sequence_order for affected fields
      if (reorderedField.sequence_order > currentOrder) {
        // Moving down: Decrement sequence_order for fields that are moved down
        await queryRunner.manager
          .createQueryBuilder()
          .update(FormFieldEntity)
          .set({ sequence_order: () => `"sequence_order" - 1` })
          .where(
            'page_id = :pageId AND sequence_order > :currentOrder AND sequence_order <= :newOrder',
            {
              pageId: currentField.page_id,
              currentOrder,
              newOrder: reorderedField.sequence_order,
            },
          )
          .execute();
      } else if (reorderedField.sequence_order < currentOrder) {
        // Moving up: Increment sequence_order for fields that are moved up
        await queryRunner.manager
          .createQueryBuilder()
          .update(FormFieldEntity)
          .set({ sequence_order: () => `"sequence_order" + 1` })
          .where(
            'page_id = :pageId AND sequence_order >= :newOrder AND sequence_order < :currentOrder',
            {
              pageId: currentField.page_id,
              currentOrder,
              newOrder: reorderedField.sequence_order,
            },
          )
          .execute();
      }

      //Set the new sequence_order
      await queryRunner.manager
        .createQueryBuilder()
        .update(FormFieldEntity)
        .set({
          sequence_order: reorderedField.sequence_order,
          updated: { id: user.id },
        })
        .where('id = :id', { id: reorderedField.id })
        .execute();

      await queryRunner.commitTransaction();
      return {
        message: 'Re Ordered field successfully',
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError(`Error re ordering Form Field`, this.logger, error);
      throw new InternalServerErrorException(
        `Failed to re order field :  ${error.message}`,
      );
    } finally {
      await queryRunner.release();
    }
  }

  async update(
    tenantConnection: DataSource,
    id: Uuid,
    updateFormFieldData: UpdateFormFieldDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const formFieldRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        FormFieldEntity,
      );

      const formFieldUpdate = await formFieldRepository.update(id, {
        ...updateFormFieldData,
        updated: { id: user.id },
      });

      if (formFieldUpdate.affected === 0) {
        throw new NotFoundException('Form Field does not exist');
      }

      return { message: 'Form Field updated successfully' };
    } catch (error) {
      logError('Error updating formfield', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            `Failed to update form field :  ${error.message}`,
          );
    }
  }
}
