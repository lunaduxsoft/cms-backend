import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { Uuid } from 'src/common/types/common.type';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { DataSource, EntityManager } from 'typeorm';
import { CaseSubStatusEntity } from '../../case-management-workspace/case-sub-status/entities/case-sub-status.entity';
import { CaseSubStatusTatTrackerEntity } from './entities/case-sub-status-tat-tracker.entity';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { plainToInstance } from 'class-transformer';
import { CaseUserTatDetailDto } from './dto/case-user-tat-detail.dto';
import { CaseSubStatusTatDetailDto } from './dto/case-sub-status-tat-detail.dto';
import { EvaluateTatDueDateDto } from './dto/evaluate-tat-due-date.dto';
import { TatStatus } from 'src/constants/enums/case-management/tat.enums';
import { HolidayListEntity } from '../../masters/holiday-list/entity/holiday-list.entity';
import { CaseWorkflowUserTatEntity } from '../case-workflow-manager/entities/case-workflow-user-tat.entity';

@Injectable()
export class CaseTatService {
  private readonly logger = new Logger(CaseTatService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}
  async evaluateCaseTat(
    queryRunnerManager: EntityManager,
    caseId: Uuid,
    caseUserLevelIds: Uuid | Uuid[],
    subStatusId?: Uuid,
    caseActionDate?: Date,
    tatDueDate?: Date,
  ) {
    try {
      await this.setUserLevelTat(queryRunnerManager, caseId, caseUserLevelIds);

      if (subStatusId) {
        await this.setSubStatusTat(
          queryRunnerManager,
          caseId,
          subStatusId,
          caseActionDate,
          tatDueDate,
        );
      }
    } catch (error) {
      logError('Error calculating case tat', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to calculate case tat');
    }
  }

  async calculateSubStatusTat(
    tenantConnection: DataSource,
    evaluateTat: EvaluateTatDueDateDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const subStatusRepository =
        queryRunner.manager.getRepository(CaseSubStatusEntity);

      const subStatusTat = await subStatusRepository.findOne({
        where: { id: evaluateTat.sub_status_id },
        select: ['tat_days'],
      });

      if (!subStatusTat) {
        return;
      }
      const tatDueDate = await this.addWorkingDays(
        queryRunner.manager,
        subStatusTat.tat_days,
        evaluateTat.case_tat_action_date,
      );

      await queryRunner.commitTransaction();

      return {
        data: { tat: tatDueDate },
      };
    } catch (error) {
      logError('Error calculating substatus tat', this.logger, error);
      await queryRunner.rollbackTransaction();

      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to calculate substatus tat');
    } finally {
      await queryRunner.release();
    }
  }

  async setUserLevelTat(
    queryRunnerManager: EntityManager,
    caseId: Uuid,
    caseUserLevelIds: Uuid | Uuid[],
  ): Promise<void> {
    try {
      const userLevelIds = Array.isArray(caseUserLevelIds)
        ? caseUserLevelIds
        : [caseUserLevelIds];

      if (!userLevelIds.length) {
        return;
      }
      const caseUserTatRepository = queryRunnerManager.getRepository(
        CaseWorkflowUserTatEntity,
      );

      const userTats = await caseUserTatRepository
        .createQueryBuilder('userTat')
        .where('userTat.case_user_level_id IN (:...userLevelIds)', {
          userLevelIds,
        })
        .select(['userTat.case_user_level_id', 'userTat.tat_days'])
        .getMany();

      if (!userTats.length) {
        return;
      }

      // this.logger.debug('tatDueDate : ', tatDueDate);

      const existingTat = await caseUserTatRepository
        .createQueryBuilder('userTat')
        .leftJoinAndSelect('userTat.case_user_level', 'case_user_level')
        .select(['userTat.id'])
        .where('case_user_level.case_id = :caseId', { caseId })
        .getOne();

      if (existingTat) {
        await caseUserTatRepository.update(existingTat.id, {
          tat_status: TatStatus.RESOLVED,
          resolved_at: () => 'CURRENT_TIMESTAMP',
        });
      }

      await Promise.all(
        userTats.map(async (userTat) => {
          const tatDueDate = await this.addWorkingDays(
            queryRunnerManager,
            userTat.tat_days,
          );
          const result = await caseUserTatRepository
            .createQueryBuilder()
            .update(CaseWorkflowUserTatEntity)
            .set({ tat_due_date: tatDueDate })
            .where('case_user_level_id = :id', {
              id: userTat.case_user_level_id,
            })
            .execute();

          if (result.affected === 0) {
            throw new InternalServerErrorException(
              'TAT update failed: No matching record found',
            );
          }
        }),
      );
    } catch (error) {
      logError('Error calculating user level tat', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to calculate user level tat',
          );
    }
  }

  async setSubStatusTat(
    queryRunnerManager: EntityManager,
    caseId: Uuid,
    subStatusId: Uuid,
    caseActionDate: Date,
    tatDueDate: Date,
  ): Promise<void> {
    try {
      if (!caseActionDate) {
        throw new BadRequestException('Please select assinged date');
      }
      if (!tatDueDate) {
        return;
      }
      const subStatusRepository =
        queryRunnerManager.getRepository(CaseSubStatusEntity);

      const subStatusTatTrackerRepository = queryRunnerManager.getRepository(
        CaseSubStatusTatTrackerEntity,
      );

      const subStatusTat = await subStatusRepository.findOne({
        where: { id: subStatusId },
        select: ['tat_days'],
      });

      if (!subStatusTat) {
        return;
      }

      const existingTat = await subStatusTatTrackerRepository.findOne({
        where: {
          case_id: caseId,
          tat_status: TatStatus.PENDING,
        },
      });

      if (existingTat) {
        await subStatusTatTrackerRepository.update(existingTat.id, {
          tat_status: TatStatus.RESOLVED,
          resolved_at: () => 'CURRENT_TIMESTAMP',
        });
      }

      await subStatusTatTrackerRepository.insert({
        case_id: caseId,
        case_sub_status_id: subStatusId,
        tat_days: subStatusTat.tat_days,
        case_tat_action_date: caseActionDate,
        tat_due_date: tatDueDate,
      });
    } catch (error) {
      logError('Error calculating sub status tat', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to calculate sub status tat',
          );
    }
  }

  async addWorkingDays(
    queryRunnerManager: EntityManager,
    daysToAdd: number,
    startDate: Date = new Date(),
  ): Promise<Date> {
    let currentDate = new Date(startDate);
    let addedDays = 0;

    const holidayRepository =
      queryRunnerManager.getRepository(HolidayListEntity);

    const holidays = await holidayRepository.find({
      select: ['date'],
    });

    const holidaySet = new Set(
      holidays.map((holiday) => holiday.date.toISOString().split('T')[0]),
    );

    while (addedDays < daysToAdd) {
      currentDate.setDate(currentDate.getDate() + 1);

      const isoDate = currentDate.toISOString().split('T')[0];
      const isWeekend =
        currentDate.getDay() === 0 || currentDate.getDay() === 6;
      const isHoliday = holidaySet.has(isoDate);

      if (!isWeekend && !isHoliday) {
        addedDays++;
      }
    }

    return currentDate;
  }

  async getCaseUserTatDetails(
    tenantConnection: DataSource,
    caseUserLevelId: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const caseUserTatRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CaseWorkflowUserTatEntity,
      );

      const userTat = await caseUserTatRepository
        .createQueryBuilder('caseUserTat')
        .select([
          'caseUserTat.id',
          'caseUserTat.case_user_level_id',
          'caseUserTat.tat_days',
          'caseUserTat.tat_due_date',
          'caseUserTat.tat_status',
        ])
        .where('caseUserTat.case_user_level_id = :caseUserLevelId', {
          caseUserLevelId,
        })
        .getOne();

      return {
        data: plainToInstance(CaseUserTatDetailDto, userTat, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      logError(
        'Error fetching case user level tat details',
        this.logger,
        error,
      );
      throw new InternalServerErrorException(
        'Failed to fetch case user level tat details',
      );
    }
  }

  async getCaseSubStatusTatDetails(
    tenantConnection: DataSource,
    caseId: Uuid,
    caseSubStatusId: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const subStatusTatTrackerRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          CaseSubStatusTatTrackerEntity,
        );

      const subStatusTat = await subStatusTatTrackerRepository
        .createQueryBuilder('subStatusTatTracker')
        .select([
          'subStatusTatTracker.id',
          'subStatusTatTracker.case_tat_action_date',
          'subStatusTatTracker.tat_days',
          'subStatusTatTracker.tat_due_date',
          'subStatusTatTracker.tat_status',
        ])
        .where('subStatusTatTracker.case_id = :caseId', { caseId })
        .andWhere('subStatusTatTracker.case_sub_status_id = :caseSubStatusId', {
          caseSubStatusId,
        })
        .orderBy('subStatusTatTracker.created_at', 'DESC')
        .getOne();

      return {
        data: {
          subStatusTat: plainToInstance(
            CaseSubStatusTatDetailDto,
            subStatusTat,
            {
              excludeExtraneousValues: true,
            },
          ),
        },
      };
    } catch (error) {
      logError(
        'Error fetching case user level tat details',
        this.logger,
        error,
      );
      throw new InternalServerErrorException(
        'Failed to fetch case user level tat details',
      );
    }
  }
}
