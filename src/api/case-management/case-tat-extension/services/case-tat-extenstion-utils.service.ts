import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { Uuid } from 'src/common/types/common.type';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { EntityManager } from 'typeorm';
import { CaseTatExtensionApprovalEntity } from '../entities/case-tat-extension-approval.entity';
import { TatType } from 'src/constants/enums/case-management/tat.enums';
import { CaseTatService } from 'src/api/case-management/case-tat/case-tat.service';
import { CaseSubStatusTatTrackerEntity } from 'src/api/case-management/case-tat/entities/case-sub-status-tat-tracker.entity';
import { CaseWorkflowUserTatEntity } from 'src/api/case-management/case-workflow-manager/entities/case-workflow-user-tat.entity';

@Injectable()
export class CaseTatExtensionUtilsService {
  private readonly logger = new Logger(CaseTatExtensionUtilsService.name);

  constructor(private readonly caseTatService: CaseTatService) {}

  async evaluateTatExtension(
    queryRunnerManager: EntityManager,
    tatRequest: CaseTatExtensionApprovalEntity,
  ) {
    try {
      const tatType = tatRequest.tat_extension_request.tat_type;

      const tatDueDate =
        tatType === TatType.SUB_STATUS_TAT
          ? tatRequest.tat_extension_request.case_sub_status_tat_tracker
              .tat_due_date
          : tatRequest.tat_extension_request.case_user_tat.tat_due_date;

      const extendedTatDueDate = await this.caseTatService.addWorkingDays(
        queryRunnerManager,
        tatRequest.tat_extension_request.tat_extension_days,
        tatDueDate,
      );

      await this.extendTat({
        queryRunnerManager,
        extendedTatDueDate,
        tatType,
        subStatusTrackerId:
          tatRequest.tat_extension_request.case_sub_status_tat_tracker_id,
        userTatId: tatRequest.tat_extension_request.case_user_tat_id,
      });
    } catch (error) {
      logError('Error calculating Tat Extension', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to calculate Tat Extension',
      );
    }
  }

  async extendTat({
    queryRunnerManager,
    extendedTatDueDate,
    tatType,
    subStatusTrackerId,
    userTatId,
  }: {
    queryRunnerManager: EntityManager;
    extendedTatDueDate: Date;
    tatType: TatType;
    subStatusTrackerId: Uuid | null;
    userTatId: Uuid | null;
  }) {
    if (tatType === TatType.SUB_STATUS_TAT) {
      const subStatusTatTrackerRepository = queryRunnerManager.getRepository(
        CaseSubStatusTatTrackerEntity,
      );

      const result = await subStatusTatTrackerRepository.update(
        subStatusTrackerId,
        {
          tat_due_date: extendedTatDueDate,
        },
      );

      if (result.affected === 0) {
        throw new InternalServerErrorException(
          'Failed to extend SubStatus Tat ',
        );
      }
    } else {
      const caseUserTatRepository = queryRunnerManager.getRepository(
        CaseWorkflowUserTatEntity,
      );

      const result = await caseUserTatRepository.update(userTatId, {
        tat_due_date: extendedTatDueDate,
      });

      if (result.affected === 0) {
        throw new InternalServerErrorException('Failed to extend User Tat ');
      }
    }
  }
}
