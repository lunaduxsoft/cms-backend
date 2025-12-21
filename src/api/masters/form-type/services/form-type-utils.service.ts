import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { ProductKeyFilterDto } from 'src/common/dto/product-key-filter.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { DataSource } from 'typeorm';
import { FormTypeEntity } from '../entities/form-type.entity';

@Injectable()
export class FormTypeUtilsService {
  private readonly logger = new Logger(FormTypeUtilsService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async getAllForms(
    tenantConnection: DataSource,
    productKeyQueryParam: ProductKeyFilterDto,
  ): Promise<CommonResponseDto> {
    try {
      const formTypeRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        FormTypeEntity,
      );

      const query = formTypeRepository
        .createQueryBuilder('formType')
        .leftJoinAndSelect(
          'formType.forms',
          'form',
          'form.is_active = :isActive',
          { isActive: true },
        )
        .select([
          'formType.id',
          'formType.name',
          'form.id',
          'form.name',
          'form.created_at',
          'form.is_active',
        ])
        .where('formType.is_active = :isActiveFormType', {
          isActiveFormType: true,
        })
        .orderBy('form.created_at', 'DESC');

      if (productKeyQueryParam.productKey) {
        query.andWhere('formType.product_key = :productKey', {
          productKey: productKeyQueryParam.productKey,
        });
      }

      const formsList = await query.getMany();

      return {
        data: plainToInstance(MinimalObjectDto, formsList),
      };
    } catch (error) {
      logError('Error fetching records', this.logger, error);
      throw new InternalServerErrorException('Failed to retrieve records');
    }
  }

  async getDropdown(
    tenantConnection: DataSource,
    productKeyQueryParam: ProductKeyFilterDto,
  ): Promise<CommonResponseDto> {
    try {
      const formTypeRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        FormTypeEntity,
      );

      const query = formTypeRepository
        .createQueryBuilder('formType')
        .select(['formType.id', 'formType.name'])
        .where('formType.is_active = true')
        .orderBy('formType.created_at', 'DESC');

      if (productKeyQueryParam.productKey) {
        query.andWhere('formType.product_key = :productKey', {
          productKey: productKeyQueryParam.productKey,
        });
      }

      const formTypesList = await query.getMany();

      return {
        data: plainToInstance(MinimalObjectDto, formTypesList, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      logError('Error fetching records', this.logger, error);
      throw new InternalServerErrorException('Failed to retrieve records');
    }
  }
}
