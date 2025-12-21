import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { EntityLevelEntity } from 'src/api/entity-hierarchy-module/entity-level/entities/entity-level.entity';
import { ProductTypeEntity } from 'src/api/masters/product-type/entities/product-type.entity';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { FormInputInterface } from 'src/common/interface/form-input.interface';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { DataSource } from 'typeorm';

@Injectable()
export class CaseTemplateGenerationUtilsService {
  private readonly logger = new Logger(CaseTemplateGenerationUtilsService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async getEntityLevels(
    tenantConnection: DataSource,
  ): Promise<EntityLevelEntity[]> {
    try {
      const entityLevelRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        EntityLevelEntity,
      );
      const entityLevels = await entityLevelRepository
        .createQueryBuilder('entity_level')
        .select(['entity_level.name', 'entity_level.level_hierarchy'])
        .where('entity_level.is_active =:isActive', { isActive: true })
        .orderBy('entity_level.level_hierarchy', 'ASC')
        .getMany();

      return entityLevels;
    } catch (error) {
      logError('Error Fetching Entity Levels', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to Retrieve Entity Levels',
      );
    }
  }

  async getProductTypeById(
    tenantConnection: DataSource,
    formInput: FormInputInterface,
  ): Promise<ProductTypeEntity> {
    try {
      const productTypeRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        ProductTypeEntity,
      );

      const productTypeId = formInput['product_type_id'];

      const productType = await productTypeRepository
        .createQueryBuilder('productType')
        .select(['productType.name'])
        .where('productType.id =:productTypeId', { productTypeId })
        .getOne();

      return productType;
    } catch (error) {
      logError('Error fetching Product Type', this.logger, error);
      throw new InternalServerErrorException('Failed to retrieve Product Type');
    }
  }
}
