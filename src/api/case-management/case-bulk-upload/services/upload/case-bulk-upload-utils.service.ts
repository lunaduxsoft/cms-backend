import { Injectable, Logger } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validateOrReject } from 'class-validator';
import {
  CreateCaseDto,
  RemainingFormsDto,
} from 'src/api/case-management/case/dto/create-case.dto';
import { FormEntity } from 'src/api/forms-and-fields/form/entities/form.entity';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { DataSource, Repository } from 'typeorm';
import { CaseFormMetaDto } from '../../dto/case-form-meta.dto';
import { TransformedCaseRowDto } from '../../dto/transformed-case-row.dto';
import { ProductTypeEntity } from 'src/api/masters/product-type/entities/product-type.entity';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { EntityHierarchyEntity } from 'src/api/entity-hierarchy-module/entity-hierarchy/entities/entity-hierarchy.entity';
import { EntityLevelEntity } from 'src/api/entity-hierarchy-module/entity-level/entities/entity-level.entity';
import { EntityHierarchyDto } from 'src/common/dto/entity-hierarchy-dto';
import { EntityHierarchyRowDto } from '../../dto/case-bulk-upload.dto';
import { Uuid } from 'src/common/types/common.type';

@Injectable()
export class CaseBulkUploadUtilsService {
  private readonly logger = new Logger(CaseBulkUploadUtilsService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async getMappedForm(
    tenantConnection: DataSource,
    formId: Uuid,
    isQuickAdd: boolean,
  ): Promise<FormEntity> {
    const formRepository = this.repositoryProvider.getRepository(
      tenantConnection,
      FormEntity,
    );

    const query = formRepository
      .createQueryBuilder('form')
      .leftJoinAndSelect('form.pages', 'pages')
      .leftJoinAndSelect('pages.formFields', 'formFields')
      .leftJoinAndSelect('formFields.field', 'field')
      .leftJoinAndSelect(
        'field.options',
        'options',
        'options.is_active = :isActive',
        { isActive: true },
      )
      .select([
        'form.id',
        'form.name',
        'form.description',
        'pages.id',
        'pages.sequence_order',
        'pages.name',
        'pages.description',
        'formFields.id',
        'formFields.sequence_order',
        'formFields.name',
        'formFields.default_value',
        'formFields.tooltip',
        'formFields.isQuickAddEnabled',
        'formFields.validation_rules',
        'field.type',
        'options.id',
        'options.name',
      ])
      .where('form.id = :formId', { formId })
      .orderBy('formFields.sequence_order', 'ASC');

    if (isQuickAdd) {
      query.andWhere('formFields.isQuickAddEnabled = true');
    }

    return await query.getOne();
  }

  buildCaseDto(
    transformed: TransformedCaseRowDto,
    formMetaData: CaseFormMetaDto,
    remainingForms: RemainingFormsDto[],
  ): CreateCaseDto {
    const dto = plainToInstance(CreateCaseDto, {
      entity_hierarchy: transformed.mappedEntities,
      product_type_id: transformed.mappedProductType,
      is_quick_add: true,
      form_data: {
        form_type_id: formMetaData.form_type_id,
        form_id: formMetaData.form_id,
        sequence_order: formMetaData.sequence_order,
        formFields: transformed.mappedFormFields,
      },
      remaining_forms: remainingForms,
    });

    return dto;
  }

  async validateCaseDto(dto: CreateCaseDto): Promise<void> {
    await validateOrReject(dto);
  }

  async getProductTypeByName(
    tenantConnection: DataSource,
    productTypeName: string,
    rowErrors: string[],
  ): Promise<ProductTypeEntity> | null {
    try {
      const productTypeRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        ProductTypeEntity,
      );

      const productType = await productTypeRepository
        .createQueryBuilder('pt')
        .where('LOWER(pt.name) = LOWER(:name)', {
          name: productTypeName.trim(),
        })
        .select(['pt.id'])
        .getOne();

      if (!productType) {
        rowErrors.push(`Product Type not found "${productTypeName}"`);
        return null;
      }

      return productType;
    } catch (error) {
      logError('Error fetching Product Type', this.logger, error);
      rowErrors.push(`Failed to fetch Product Type "${productTypeName}"`);
      return null;
    }
  }

  async mapEntityDataToIds(
    entityRepository: Repository<EntityHierarchyEntity>,
    entityLevels: EntityLevelEntity[],
    entityData: EntityHierarchyRowDto,
    rowErrors: string[],
  ): Promise<EntityHierarchyDto[]> {
    const mappedEntities: EntityHierarchyDto[] = [];

    for (const [levelName, value] of Object.entries(entityData)) {
      const normalizedLevelName = String(levelName).trim().toLowerCase();
      const normalizedValue = String(value).trim();

      if (!normalizedValue) {
        rowErrors.push(`No entity value for "${levelName}"`);
        continue;
      }
      const level = entityLevels.find(
        (lvl) => lvl.name.toLowerCase() === normalizedLevelName,
      );

      if (!level) {
        rowErrors.push(`Unknown entity level "${levelName}"`);
        continue;
      }

      const entity = await entityRepository
        .createQueryBuilder('entity')
        .where('LOWER(entity.name) = LOWER(:name)', { name: normalizedValue })
        .andWhere('entity.level_hierarchy_id = :lvl', {
          lvl: level.level_hierarchy,
        })
        .select(['entity.id', 'entity.level_hierarchy_id'])
        .getOne();

      if (!entity) {
        rowErrors.push(`Entity "${value}" not found for level "${level.name}"`);
        continue;
      }

      mappedEntities.push({
        entity_id: entity.id,
        level_hierarchy_id: entity.level_hierarchy_id,
      });
    }

    return mappedEntities;
  }
}
