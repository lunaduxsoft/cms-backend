import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { DataSource, In } from 'typeorm';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { CaseWorkflowCreationRuleEntity } from '../entities/case-workflow-creation-rule.entity';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { applyPaginationAndColumns } from 'src/utils/offset-pagination';
import { plainToInstance } from 'class-transformer';
import { CaseWorkflowCreationRuleListDto } from '../dto/case-workflow-creation-rule-list.dto';
import { Uuid } from 'src/common/types/common.type';
import { CaseWorkflowCreationRuleDto } from '../dto/case-workflow-creation-rule.dto';
import { CommonReorderDto } from 'src/common/dto/common-reorder.dto';
import { StatusDto } from 'src/common/dto/toggle-status.dto';
import { CaseWorkflowPlaceholder } from 'src/constants/enums/case-management/case-workflow.enums';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
@Injectable()
export class CaseWorkflowCreationRuleService {
  private readonly logger = new Logger(CaseWorkflowCreationRuleService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async getAll(
    tenantConnection: DataSource,
    queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<CaseWorkflowCreationRuleListDto>> {
    try {
      const caseWorkflowCreationRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          CaseWorkflowCreationRuleEntity,
        );
      const query = caseWorkflowCreationRepository
        .createQueryBuilder('caseWorkflowCreationRule')
        .select([
          'caseWorkflowCreationRule.id',
          'caseWorkflowCreationRule.name',
          'caseWorkflowCreationRule.description',
          'caseWorkflowCreationRule.is_active',
          'caseWorkflowCreationRule.sequence_order',
          'caseWorkflowCreationRule.created_at',
        ])
        .orderBy('caseWorkflowCreationRule.sequence_order', 'ASC');

      if (queryParam.q) {
        query.andWhere('caseWorkflowCreationRule.name ILIKE :q', {
          q: `%${queryParam.q}%`,
        });
      }

      const [list, metaDto] =
        await applyPaginationAndColumns<CaseWorkflowCreationRuleEntity>(
          query,
          queryParam,
          'caseWorkflowCreationRule',
          { skipCount: false, takeAll: false },
        );
      return new OffsetPaginatedDto(
        plainToInstance(CaseWorkflowCreationRuleListDto, list, {
          excludeExtraneousValues: true,
        }),
        metaDto,
      );
    } catch (error) {
      this.logger.error('Error fetching Case WorkFlow Creation Rules', error);
      throw new InternalServerErrorException(
        'Failed to retrieve Case WorkFlow Creation Rules',
      );
    }
  }

  async getById(
    tenantConnection: DataSource,
    id: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const caseWorkflowCreationRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          CaseWorkflowCreationRuleEntity,
        );

      const caseWorkflowCreationRule = await caseWorkflowCreationRepository
        .createQueryBuilder('caseWorkflowCreationRule')
        .leftJoinAndSelect(
          'caseWorkflowCreationRule.case_workflow_creation_condition',
          'case_workflow_creation_condition',
        )
        .leftJoinAndSelect(
          'caseWorkflowCreationRule.case_workflow_creation_notification_action',
          'case_workflow_creation_notification_action',
        )
        .leftJoinAndSelect('caseWorkflowCreationRule.created', 'created')
        .leftJoinAndSelect('caseWorkflowCreationRule.updated', 'updated')
        .where('caseWorkflowCreationRule.id = :id', { id })
        .select([
          'caseWorkflowCreationRule',
          'case_workflow_creation_condition',
          'case_workflow_creation_notification_action',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
        ])
        .getOne();

      if (!caseWorkflowCreationRule)
        throw new NotFoundException(
          'Case WorkFlow Creation Rule does not exist',
        );
      return {
        data: plainToInstance(
          CaseWorkflowCreationRuleDto,
          caseWorkflowCreationRule,
          {
            excludeExtraneousValues: true,
          },
        ),
      };
    } catch (error) {
      this.logger.error(
        `Error retrieving Case WorkFlow Creation Rule ${id}`,
        error,
      );
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to retrieve Case WorkFlow Creation Rule',
          );
    }
  }

  async reorderCaseWorkflowCreationRule(
    tenantConnection: DataSource,
    reorderedWorflow: CommonReorderDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const currentRecord = await queryRunner.manager
        .getRepository(CaseWorkflowCreationRuleEntity)
        .createQueryBuilder('caseWorkflowCreationRule')
        .where('caseWorkflowCreationRule.id = :id', { id: reorderedWorflow.id })
        .select([
          'caseWorkflowCreationRule.id as id',
          'caseWorkflowCreationRule.sequence_order as sequence_order',
        ])
        .getRawOne();

      if (!currentRecord)
        throw new BadRequestException(
          `Case WorkFlow Creation Rule with ID ${reorderedWorflow.id} does not exists`,
        );

      const currentOrder = currentRecord.sequence_order;
      const newOrder = reorderedWorflow.sequence_order;

      // pratham - Temporarily set to an out-of-range value to avoid unique constraint collision
      await queryRunner.manager
        .createQueryBuilder()
        .update(CaseWorkflowCreationRuleEntity)
        .set({ sequence_order: -9999 }) // neutral value
        .where('id = :id', { id: reorderedWorflow.id })
        .execute();

      //Update sequence_order
      if (newOrder > currentOrder) {
        // Moving down: Decrement sequence_order
        await queryRunner.manager
          .createQueryBuilder()
          .update(CaseWorkflowCreationRuleEntity)
          .set({ sequence_order: () => `"sequence_order" - 1` })
          .where(
            'sequence_order > :currentOrder AND sequence_order <= :newOrder',
            {
              currentOrder,
              newOrder,
            },
          )
          .execute();
      } else if (newOrder < currentOrder) {
        // Moving up: Increment sequence_order for fields that are moved up
        await queryRunner.manager
          .createQueryBuilder()
          .update(CaseWorkflowCreationRuleEntity)
          .set({ sequence_order: () => `"sequence_order" + 1` })
          .where(
            'sequence_order >= :newOrder AND sequence_order < :currentOrder',
            {
              currentOrder,
              newOrder,
            },
          )
          .execute();
      }

      //Set the new sequence_order
      await queryRunner.manager
        .createQueryBuilder()
        .update(CaseWorkflowCreationRuleEntity)
        .set({
          sequence_order: reorderedWorflow.sequence_order,
          updated: { id: user.id },
        })
        .where('id = :id', { id: reorderedWorflow.id })
        .execute();

      await queryRunner.commitTransaction();
      return {
        message: 'Re Ordered Case WorkFlow Creation Rule successfully',
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError(
        `Error re ordering Case WorkFlow Creation Rule`,
        this.logger,
        error,
      );
      throw new InternalServerErrorException(
        `Failed to re order Case WorkFlow Creation Rule :  ${error.message}`,
      );
    } finally {
      await queryRunner.release();
    }
  }

  async toggleStatus(
    tenantConnection: DataSource,
    updateIds: StatusDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const caseWorkflowCreationRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          CaseWorkflowCreationRuleEntity,
        );
      const result = await caseWorkflowCreationRepository.update(
        { id: In(updateIds.ids) },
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
      this.logger.error(`Error toggling status for IDs ${updateIds}`, error);
      throw new InternalServerErrorException('Failed to update status');
    }
  }

  async getCaseCreationPlaceholders(): Promise<CommonResponseDto> {
    try {
      const excluded: CaseWorkflowPlaceholder[] = [
        CaseWorkflowPlaceholder.FRAUD_NATURE,
        CaseWorkflowPlaceholder.CASE_STATUS,
      ];

      const filteredPlaceholders = Object.values(
        CaseWorkflowPlaceholder,
      ).filter((palceholder) => !excluded.includes(palceholder));

      return {
        data: filteredPlaceholders,
      };
    } catch (error) {
      logError(
        'Error retrieving Case Creation Placeholders',
        this.logger,
        error,
      );
      throw new InternalServerErrorException(
        'Failed to retrieve Case Creation Placeholders',
      );
    }
  }
}
