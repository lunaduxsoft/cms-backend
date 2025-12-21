import {
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { CreateSubFormDto } from './dto/create-sub-from.dto';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { FormEntity } from '../form/entities/form.entity';
import { FormFieldType, FormType } from 'src/constants/enums/form-fields.enum';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { Uuid } from 'src/common/types/common.type';
import { FormFieldEntity } from '../form-field/entites/form-field.entity';
import { CreateSubFormSectionDto } from './dto/create-sub-form-section.dto';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { plainToInstance } from 'class-transformer';
import { SubFormDto } from './dto/sub-form.dto';
import { PageEntity } from '../page/entities/page.entity';

@Injectable()
export class SubFormService {
  private readonly logger = new Logger(SubFormService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async createSubForm(
    tenantConnection: DataSource,
    createSubFormData: CreateSubFormDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const formRepository = queryRunner.manager.getRepository(FormEntity);
      const pageRepository = queryRunner.manager.getRepository(PageEntity);

      const subFormResult = await formRepository.insert({
        product_key: createSubFormData.product_key,
        type: FormType.SUBFORM,
        name: createSubFormData.name,
        description: createSubFormData.description,
        created: { id: user.id },
      });

      const subFormId = subFormResult.identifiers[0].id;

      await pageRepository.insert({
        form: { id: subFormId },
        created: { id: user.id },
      });

      const formFieldSection: CreateSubFormSectionDto = {
        form_id: subFormId,
        name: createSubFormData.name,
        sequence_order: createSubFormData.sequence_order,
      };

      this.createSubFormSection(
        queryRunner.manager,
        createSubFormData.parent_page_id,
        subFormId,
        formFieldSection,
        user,
      );
      await queryRunner.commitTransaction();
      return {
        message: 'Sub Form Created Successfully',
        data: { form_id: subFormId },
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError('Error Creating Sub Form', this.logger, error);
      if (error.code === '23505' || error.detail.includes('name')) {
        throw new ConflictException(
          'Sub Form or Form with this name already exists',
        );
      }
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to create sub form');
    } finally {
      await queryRunner.release();
    }
  }

  async createSubFormSection(
    queryRunnerManager: EntityManager,
    parentPageId: Uuid,
    subFormId: Uuid,
    createformFieldData: CreateSubFormSectionDto,
    user: MinimalUserDto,
  ): Promise<void> {
    const newOrder = createformFieldData.sequence_order;

    try {
      const formFieldRepository =
        queryRunnerManager.getRepository(FormFieldEntity);

      await queryRunnerManager
        .createQueryBuilder()
        .update(FormFieldEntity)
        .set({ sequence_order: () => `"sequence_order" + 1` })
        .where('page_id = :parentPageId AND sequence_order >= :newOrder', {
          parentPageId,
          newOrder,
        })
        .execute();

      await formFieldRepository.insert({
        ...createformFieldData,
        sub_form_id: subFormId,
        form_field_type: FormFieldType.SUBFORM,
        page: { id: parentPageId },
        field: null,
        created: { id: user.id },
      });
    } catch (error) {
      logError(`Error adding SubForm Section field`, this.logger, error);
      throw new InternalServerErrorException(
        `Failed to add subform section field`,
      );
    }
  }

  async getSubFormById(
    tenantConnection: DataSource,
    id: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const formrepository = this.repositoryProvider.getRepository(
        tenantConnection,
        FormEntity,
      );

      const subform = await formrepository
        .createQueryBuilder('subform')
        .leftJoinAndSelect('subform.pages', 'pages')
        .leftJoinAndSelect('pages.formFields', 'formFields')
        .leftJoinAndSelect('formFields.field', 'field')
        .leftJoinAndSelect('field.options', 'options')
        .leftJoinAndSelect('subform.created', 'created')
        .leftJoinAndSelect('subform.updated', 'updated')
        .where('subform.id = :id', { id })
        .select([
          'subform',
          'pages',
          'formFields',
          'field.id',
          'field.name',
          'field.type',
          'options.id',
          'options.name',
          'options.is_active',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
        ])
        .orderBy('formFields.sequence_order', 'ASC')
        .getOne();

      if (!subform) throw new NotFoundException('Sub Form does not exist');

      return {
        data: plainToInstance(SubFormDto, subform, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      logError('Error retrieving sub form', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to retrieve sub form');
    }
  }
}
