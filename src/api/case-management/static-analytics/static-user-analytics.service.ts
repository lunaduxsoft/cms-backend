import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { CaseEntity } from 'src/api/case-management/case/entities/case.entity';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { DataSource } from 'typeorm';
import { StaticAnalyticsQueryOptionsDto } from './dto/static-analytics-query-params.dto';
import { CaseStepStatusEntity } from 'src/api/case-management/case-workflow-execution/entities/case-step-status.entity';
import { CaseStepStatus } from 'src/constants/enums/case-management/fraud-workflow.enums';
import { UserLevelCta } from 'src/constants/enums/case-management/fraud-workflow.enums';
import { SetCtaConfigDto } from 'src/api/case-management-workspace/fraud-workflow/workflow-user-level/dto/set-cta-config.dto';

@Injectable()
export class StaticUserAnalyticsService {
  private readonly logger = new Logger(StaticUserAnalyticsService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async awaitingMyActionCases(
    tenantConnection: DataSource,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const caseRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CaseEntity,
      );

      const cases = await caseRepository
        .createQueryBuilder('case')
        .leftJoinAndSelect(
          'case.case_assignment',
          'case_assignment',
          'case_assignment.is_active = :isActive',
          { isActive: true },
        )
        .where('case_assignment.assigned_user_id = :userId', {
          userId: user.id,
        })
        .andWhere('case_assignment.is_active = true')
        .andWhere('case.is_active = true')
        .getCount();

      return {
        data: cases,
      };
    } catch (error) {
      logError(
        'Error fetching Awaiting My Action Cases Count',
        this.logger,
        error,
      );
      throw new InternalServerErrorException(
        'Failed to fetch Awaiting My Action Cases Count',
      );
    }
  }

  async myActiveCasesCount(
    tenantConnection: DataSource,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const caseRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CaseEntity,
      );

      const cases = await caseRepository
        .createQueryBuilder('case')
        .leftJoinAndSelect('case.case_assignment', 'case_assignment')
        .leftJoinAndSelect('case.case_user_level', 'case_user_level')
        .where('case_user_level.assigned_user_id = :userId', {
          userId: user.id,
        })
        .andWhere('case.is_active = true')
        .getCount();

      return {
        data: cases,
      };
    } catch (error) {
      logError('Error fetching My Active Cases Count', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to fetch My Active Cases Count',
      );
    }
  }

  async myActiveCasesStatusWise(
    tenantConnection: DataSource,
    queryParam: StaticAnalyticsQueryOptionsDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const caseRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CaseEntity,
      );

      const query = await caseRepository
        .createQueryBuilder('case')
        .leftJoinAndSelect('case.case_status', 'case_status')
        .leftJoinAndSelect('case.case_user_level', 'case_user_level')
        .select('COUNT(*)', 'count')
        .addSelect('case_status.name', 'label')
        .where('case_user_level.assigned_user_id = :userId', {
          userId: user.id,
        })
        .andWhere('case.is_active = true')
        .groupBy('case_status.name');

      if (queryParam.fromDate) {
        query.andWhere('case.created_at >= :fromDate', {
          fromDate: queryParam.fromDate,
        });
      }
      if (queryParam.toDate) {
        query.andWhere('case.created_at <= :toDate', {
          toDate: queryParam.toDate,
        });
      }

      const cases = await query.getRawMany();

      return {
        data: cases,
      };
    } catch (error) {
      logError(
        'Error fetching My Active Cases - Case Status Wise',
        this.logger,
        error,
      );
      throw new InternalServerErrorException('Failed to fetch My Active Cases');
    }
  }

  async myActiveCasesGroupWise(
    tenantConnection: DataSource,
    queryParam: StaticAnalyticsQueryOptionsDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const caseRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CaseEntity,
      );

      const query = await caseRepository
        .createQueryBuilder('case')
        .leftJoinAndSelect('case.case_user_level', 'case_user_level')
        .leftJoinAndSelect('case.case_group_level', 'case_group_level')
        .leftJoinAndSelect('case_group_level.group', 'group')
        .select('COUNT(*)', 'count')
        .addSelect('group.name', 'label')
        .where('case_user_level.assigned_user_id = :userId', {
          userId: user.id,
        })
        .andWhere('case.is_active = true')
        .groupBy('group.name');

      if (queryParam.fromDate) {
        query.andWhere('case.created_at >= :fromDate', {
          fromDate: queryParam.fromDate,
        });
      }
      if (queryParam.toDate) {
        query.andWhere('case.created_at <= :toDate', {
          toDate: queryParam.toDate,
        });
      }

      const cases = await query.getRawMany();

      return {
        data: cases,
      };
    } catch (error) {
      logError(
        'Error fetching My Active Cases - Group Wise',
        this.logger,
        error,
      );
      throw new InternalServerErrorException('Failed to fetch My Active Cases');
    }
  }

  async myActiveCasesInternalStatusWise(
    tenantConnection: DataSource,
    queryParam: StaticAnalyticsQueryOptionsDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const caseRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CaseEntity,
      );

      const query = await caseRepository
        .createQueryBuilder('case')
        .leftJoinAndSelect('case.case_user_level', 'case_user_level')
        .select('COUNT(*)', 'count')
        .addSelect('case.is_active', 'is_active')
        .where('case_user_level.assigned_user_id = :userId', {
          userId: user.id,
        })
        .groupBy('case.is_active');

      if (queryParam.fromDate) {
        query.andWhere('case.created_at >= :fromDate', {
          fromDate: queryParam.fromDate,
        });
      }
      if (queryParam.toDate) {
        query.andWhere('case.created_at <= :toDate', {
          toDate: queryParam.toDate,
        });
      }

      const cases = await query.getRawMany();

      const statusBreakdown = cases.map((row) => ({
        label: row.is_active ? 'Active' : 'Inactive',
        count: Number(row.count),
      }));

      return {
        data: { statusBreakdown },
      };
    } catch (error) {
      logError(
        'Error fetching My Active Cases - Internal Status Wise',
        this.logger,
        error,
      );
      throw new InternalServerErrorException('Failed to fetch My Active Cases');
    }
  }

  async awaitingMyActionWise(
    tenantConnection: DataSource,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const casStepStatusRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CaseStepStatusEntity,
      );

      const activeSteps = await casStepStatusRepository
        .createQueryBuilder('caseStep')
        .leftJoinAndSelect('caseStep.case', 'case')
        .innerJoinAndSelect('caseStep.case_user_level', 'case_user_level')
        .select([
          'caseStep.step_status',
          'case_user_level.set_cta_config',
          'case.is_active',
        ])
        .where('caseStep.assigned_user_id = :userId', { userId: user.id })
        .andWhere('caseStep.step_status = :status', {
          status: CaseStepStatus.ACTIVE,
        })
        .andWhere('case.is_active = true')
        .getMany();

      const labelCountMap: Record<string, number> = {};

      for (const step of activeSteps) {
        const ctas = step.case_user_level.set_cta_config ?? [];
        const labelMap = this.mapCTAGroupToLabel(ctas);

        for (const label of Object.values(labelMap)) {
          labelCountMap[label] = 0;
          if (!labelCountMap[label]) {
            labelCountMap[label] = 0;
          }
          labelCountMap[label]++;
        }
      }

      const result = Object.entries(labelCountMap).map(([label, count]) => ({
        label,
        count,
      }));

      return {
        data: result,
      };
    } catch (error) {
      logError(
        'Error fetching My Active Cases - Internal Status Wise',
        this.logger,
        error,
      );
      throw new InternalServerErrorException('Failed to fetch My Active Cases');
    }
  }

  private mapCTAGroupToLabel(
    ctas: SetCtaConfigDto[],
  ): Record<UserLevelCta, string> {
    const result: Record<UserLevelCta, string> = {} as Record<
      UserLevelCta,
      string
    >;

    for (const cta of ctas) {
      // Use label if available, otherwise fallback to key (or format key nicely)
      result[cta.key] = cta.label ?? this.formatKeyToLabel(cta.key);
    }

    return result;
  }

  private formatKeyToLabel(key: UserLevelCta): string {
    return key.toString().replace(/_/g, ' ');
  }

  // private mapCTAGroupToLabel(ctas: string[]): string {
  //   const ctaSet = new Set(ctas);

  //   if (ctaSet.has(UserLevelCta.SEND_FOR_APPROVAL)) {
  //     return 'Pending Submission for Approval';
  //   }
  //   if (ctaSet.has(UserLevelCta.APPROVE_AND_FORWARD)) {
  //     return 'Pending Approval and Forwarding';
  //   }
  //   if (
  //     ctaSet.has(UserLevelCta.APPROVE_AND_PUSH_TO_NEXT_DEPARTMENT) &&
  //     ctaSet.has('PUSH_TO_NEXT')
  //   ) {
  //     return 'Pending Approval and Push to Next Department';
  //   }

  //   return 'Other';
  // }
}
