import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, In } from 'typeorm';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { plainToInstance } from 'class-transformer';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { applyPaginationAndColumns } from 'src/utils/offset-pagination';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { Uuid } from 'src/common/types/common.type';
import { FormRulesEntity } from '../entities/form-rules.entity';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { FormRuleDto } from '../dto/form-rules.dto';
import { FormRuleListDto } from '../dto/form-rules-list.dto';
import { StatusDto } from 'src/common/dto/toggle-status.dto';
import { FormRulesFilter } from 'src/constants/enums/rule-conditions.enums';

@Injectable()
export class FormRuleService {
  private readonly logger = new Logger(FormRuleService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async getAll(
    queryParam: QueryParamOptionsDto,
    tenantConnection: DataSource,
  ): Promise<OffsetPaginatedDto<FormRuleListDto>> {
    try {
      const formRulesRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        FormRulesEntity,
      );
      const query = await formRulesRepository
        .createQueryBuilder('formRule')
        .select([
          'formRule.id',
          'formRule.name',
          'formRule.description',
          'formRule.is_active',
          'formRule.created_at',
          'formRule.sequence_order',
        ])
        .orderBy('formRule.is_active', 'DESC')
        .addOrderBy('formRule.sequence_order', 'ASC');

      if (queryParam.q) {
        query.andWhere('formRule.name ILIKE :q', { q: `%${queryParam.q}%` });
      }

      const [list, metaDto] = await applyPaginationAndColumns<FormRulesEntity>(
        query,
        queryParam,
        'formRule',
        { skipCount: false, takeAll: false },
      );

      return new OffsetPaginatedDto(
        plainToInstance(FormRuleListDto, list, {
          excludeExtraneousValues: true,
        }),
        metaDto,
      );
    } catch (error) {
      this.logger.error('Error fetching Form Rule Conditions', error);
      throw new InternalServerErrorException(
        'Failed to retrieve Form Rule Conditions',
      );
    }
  }

  async getById(
    tenantConnection: DataSource,
    formRuleId: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const formRulesRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        FormRulesEntity,
      );
      const formRules = await formRulesRepository
        .createQueryBuilder('formRule')
        .leftJoinAndSelect(
          'formRule.form_rule_condition',
          'form_rule_condition',
        )
        .leftJoinAndSelect('formRule.form_type_mapping', 'formTypeMap')
        .leftJoinAndSelect('formTypeMap.form_type', 'formType')
        .leftJoinAndSelect('formTypeMap.form_mapping', 'formMap')
        .leftJoinAndSelect('formMap.form', 'form')
        .leftJoinAndSelect('formRule.created', 'created')
        .leftJoinAndSelect('formRule.updated', 'updated')
        .select([
          'formRule',
          'form_rule_condition',
          'form_rule_condition.form_rule_id',
          'formTypeMap.id',
          'formTypeMap.sequence_order',
          'formType.id',
          'formType.name',
          'formMap.id',
          'formMap.sequence_order',
          'form.id',
          'form.name',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
        ])
        .where('formRule.id = :id', {
          id: formRuleId,
        })
        .getOne();
      if (!formRules) throw new NotFoundException('Form Rule does not exist');

      return {
        data: plainToInstance(FormRuleDto, formRules, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      this.logger.error('Error fetching Form Rule Conditions', error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to retrieve Form Rule Conditions',
          );
    }
  }

  async toggleStatus(
    tenantConnection: DataSource,
    updateIDs: StatusDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const formRulesRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        FormRulesEntity,
      );
      const result = await formRulesRepository.update(
        { id: In(updateIDs.ids) },
        {
          is_active: () => 'NOT is_active',
          updated: { id: user.id },
        },
      );

      if (result.affected === 0) {
        throw new NotFoundException('No records found for the provided IDs');
      }
      return { message: 'Status updated successfully' };
    } catch (error) {
      this.logger.error(`Error toggling status for IDs ${updateIDs}`, error);
      throw new InternalServerErrorException('Failed to update status');
    }
  }

  async getFormRulesFilter(): Promise<CommonResponseDto> {
    try {
      return {
        data: Object.values(FormRulesFilter),
      };
    } catch (error) {
      logError('Error retrieving Form Rules Filter', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to retrieve Form Rules Filter',
      );
    }
  }
}
