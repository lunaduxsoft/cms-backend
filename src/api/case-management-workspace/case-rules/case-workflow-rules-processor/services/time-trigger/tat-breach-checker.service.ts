import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { CaseWorkflowUserTatEntity } from 'src/api/case-management/case-workflow-manager/entities/case-workflow-user-tat.entity';
import { CaseSubStatusTatTrackerEntity } from 'src/api/case-management/case-tat/entities/case-sub-status-tat-tracker.entity';
import { TatStatus } from 'src/constants/enums/case-management/tat.enums';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { getUtcToday } from 'src/utils/helper-functions/get-today-date.util';
import { DataSource, In } from 'typeorm';

@Injectable()
export class TatBreachCheckerService {
  private readonly logger = new Logger(TatBreachCheckerService.name);

  async checkAndUpdateTatBreaches(tenantConnection: DataSource): Promise<void> {
    const results = await Promise.allSettled([
      this.checkSubStatusTatBreaches(tenantConnection),
      this.checkUserTatBreaches(tenantConnection),
    ]);

    results.forEach((result, index) => {
      if (result.status === 'rejected') {
        const taskName = index === 0 ? 'SubStatus Tat' : 'User Tat';
        logError(
          `Error checking and updating ${taskName}`,
          this.logger,
          result.reason,
        );
      }
    });
  }

  private async checkSubStatusTatBreaches(
    tenantConnection: DataSource,
  ): Promise<void> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const subSatusTatTrackerRepository = queryRunner.manager.getRepository(
        CaseSubStatusTatTrackerEntity,
      );

      const today = getUtcToday();

      const pendingTats = await subSatusTatTrackerRepository
        .createQueryBuilder('subStatusTatTracker')
        .select(['subStatusTatTracker.id', 'subStatusTatTracker.tat_due_date'])
        .where('subStatusTatTracker.tat_status = :tatStatus', {
          tatStatus: TatStatus.PENDING,
        })
        .getMany();

      const breachedTats = pendingTats.filter(
        (tat) => tat.tat_due_date < today,
      );

      if (breachedTats.length > 0) {
        await subSatusTatTrackerRepository.update(
          { id: In(breachedTats.map((b) => b.id)) },
          { tat_status: TatStatus.BREACHED },
        );
      }
      await queryRunner.commitTransaction();
    } catch (error) {
      logError('Error checking and updating SubStatus Tat', this.logger, error);
      await queryRunner.rollbackTransaction();
      throw new InternalServerErrorException(
        'Faield to check and updating SubStatus Tat',
      );
    } finally {
      await queryRunner.release();
    }
  }

  private async checkUserTatBreaches(
    tenantConnection: DataSource,
  ): Promise<void> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const userTatRepository = queryRunner.manager.getRepository(
        CaseWorkflowUserTatEntity,
      );

      const today = getUtcToday();

      const pendingTats = await userTatRepository
        .createQueryBuilder('userTat')
        .select(['userTat.id', 'userTat.tat_due_date'])
        .where('userTat.tat_status = :tatStatus', {
          tatStatus: TatStatus.PENDING,
        })
        .getMany();

      const breachedTats = pendingTats.filter(
        (tat) => tat.tat_due_date < today,
      );

      if (breachedTats.length > 0) {
        await userTatRepository.update(
          { id: In(breachedTats.map((b) => b.id)) },
          { tat_status: TatStatus.BREACHED },
        );
      }
      await queryRunner.commitTransaction();
    } catch (error) {
      logError('Error checking and updating User Tat', this.logger, error);
      await queryRunner.rollbackTransaction();
      throw new InternalServerErrorException(
        'Faield to check and updating User Tat',
      );
    } finally {
      await queryRunner.release();
    }
  }
}
