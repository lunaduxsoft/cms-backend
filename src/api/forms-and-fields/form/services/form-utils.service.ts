import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { DataSource } from 'typeorm';
import { FormEntity } from '../entities/form.entity';
import { Uuid } from 'src/common/types/common.type';
import { ProductKeyFilterDto } from 'src/common/dto/product-key-filter.dto';

@Injectable()
export class FormUtilsService {
  private readonly logger = new Logger(FormUtilsService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async getDropdown(
    tenantConnection: DataSource,
    productKeyQueryParam: ProductKeyFilterDto,
  ): Promise<CommonResponseDto> {
    try {
      const formRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        FormEntity,
      );

      const query = await formRepository
        .createQueryBuilder('form')
        .select(['form.id', 'form.name'])
        .orderBy('form.created_at', 'DESC');

      if (productKeyQueryParam.productKey) {
        query.andWhere('form.product_key = :productKey', {
          productKey: productKeyQueryParam.productKey,
        });
      }

      const formsList = await query.getMany();

      return {
        data: plainToInstance(MinimalObjectDto, formsList, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      this.logger.error('Error fetching records', error);
      throw new InternalServerErrorException('Failed to retrieve records');
    }
  }

  async getFormsByFormTypeId(
    tenantConnection: DataSource,
    formTypeId: Uuid,
    productKeyQueryParam: ProductKeyFilterDto,
  ): Promise<CommonResponseDto> {
    try {
      const formRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        FormEntity,
      );
      const forms = await formRepository
        .createQueryBuilder('form')
        .leftJoin('form.form_types', 'formType')
        .where('formType.id = :formTypeId', { formTypeId })
        .select([
          'form.id',
          'form.name',
          'form.description',
          'form.version',
          'form.is_active',
        ]);

      if (productKeyQueryParam.productKey) {
        forms.andWhere('form.product_key = :productKey', {
          productKey: productKeyQueryParam.productKey,
        });
      }

      const formsList = await forms.getMany();

      return {
        data: formsList,
      };
    } catch (error) {
      this.logger.error('Error fetching forms by form type id', error);
      throw new InternalServerErrorException(
        'Failed to fetch forms by form type id',
      );
    }
  }
}
