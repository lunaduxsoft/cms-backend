import {
  HttpException,
  InternalServerErrorException,
  ConflictException,
  Logger,
  Injectable,
} from '@nestjs/common';
import { Uuid } from 'src/common/types/common.type';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { EntityManager } from 'typeorm';
import { CaseStepStatusEntity } from '../../case-workflow-execution/entities/case-step-status.entity';
import {
  CaseGroupLevelSnapshotDto,
  CaseUserLevelSnapshotDto,
  FraudWorkflowSnapshotDto,
} from '../dto/fraud-workflow-snapshot.dto';
import {
  CaseAsigneeType,
  CaseStepStatus,
} from 'src/constants/enums/case-management/fraud-workflow.enums';
import { UserLevelRole } from 'src/constants/enums/case-management/fraud-workflow.enums';
import { CaseWorkflowUserLevelEntity } from '../entities/case-workflow-user-level.entity';
import { CaseTatService } from 'src/api/case-management/case-tat/case-tat.service';
import { CaseAssignmentEntity } from '../../case/entities/case-assignment.entity';
import { WorkflowLoaderService } from './workflow-loader.service';

@Injectable()
export class CaseWorkflowInitiationService {
  private readonly logger = new Logger(CaseWorkflowInitiationService.name);

  constructor(
    private readonly workflowLoaderService: WorkflowLoaderService,
    private readonly caseTatService: CaseTatService,
  ) {}

  async activateInitialWorkflowStep(
    queryRunnerManager: EntityManager,
    caseId: Uuid,
  ) {
    try {
      const caseWorkflow: FraudWorkflowSnapshotDto =
        await this.workflowLoaderService.loadCaseWorkflowSnapshot(
          queryRunnerManager,
          caseId,
        );

      // const { caseWorkflowGroupLevel, caseWorkflowUserLevel } =
      //   await this.findFirstEligibleGroupAndUser(
      //     // queryRunnerManager,
      //     // caseId,
      //     caseWorkflow,
      //   );

      const caseWorkflowGroupLevel = caseWorkflow.case_group_level[0];
      const caseWorkflowUserLevel = caseWorkflowGroupLevel.case_user_level[0];

      if (!caseWorkflowUserLevel) {
        throw new ConflictException(
          `Group ${caseWorkflowGroupLevel.id} has no enabled user levels—cannot activate initial step.`,
        );
      }

      await this.persistInitialStepActivation(
        queryRunnerManager,
        caseId,
        caseWorkflowGroupLevel.id,
        caseWorkflowUserLevel.id,
        caseWorkflowGroupLevel.group_id,
        caseWorkflowUserLevel.assigned_user_id,
        caseWorkflowUserLevel.assigned_role as UserLevelRole,
      );

      await this.caseTatService.setUserLevelTat(
        queryRunnerManager,
        caseId,
        caseWorkflowUserLevel.id,
      );
    } catch (error) {
      logError('Error setting iniital Workflow Step', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to set initial Workflow Step',
          );
    }
  }

  private async findFirstEligibleGroupAndUser(
    // queryRunnerManager: EntityManager,
    // caseId: Uuid,
    caseWorkflow: FraudWorkflowSnapshotDto,
  ): Promise<{
    caseWorkflowGroupLevel: CaseGroupLevelSnapshotDto;
    caseWorkflowUserLevel: CaseUserLevelSnapshotDto;
  }> {
    try {
      const caseWorkflowGroups = caseWorkflow.case_group_level.sort(
        (a, b) => a.sequence_order - b.sequence_order,
      );

      // for (const caseWorkflowGroupLevel of caseWorkflowGroups) {
      //   let shouldSkip = false;
      //   if (
      //     Array.isArray(workflowGroupLevel.case_group_condition) &&
      //     workflowGroupLevel.case_group_condition.length > 0
      //   ) {
      //     shouldSkip =
      //       await this.workflowGroupCondition.evaluateWorkflowGroupRules(
      //         queryRunnerManager,
      //         workflowGroupLevel,
      //         caseId,
      //       );
      //   }
      //   if (shouldSkip) {
      //     continue;
      //   }
      // }
      const caseWorkflowGroupLevel = caseWorkflowGroups[0];
      const caseWorkflowUserLevel = caseWorkflowGroupLevel.case_user_level[0];
      if (!caseWorkflowUserLevel) {
        throw new ConflictException(
          `Group ${caseWorkflowGroupLevel.id} has no enabled user levels—cannot activate initial step.`,
        );
      }

      return { caseWorkflowGroupLevel, caseWorkflowUserLevel };
    } catch (error) {
      logError('Error finding initial Group or User', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to find intial Group or User',
          );
    }
  }

  private async persistInitialStepActivation(
    queryRunnerManager: EntityManager,
    caseId: Uuid,
    caseGroupLevelId: Uuid,
    caseUserLevelId: Uuid,
    groupId: Uuid,
    assignedUserId: Uuid | null,
    assignedRole: UserLevelRole,
  ): Promise<void> {
    try {
      const caseStepStatusRepository =
        queryRunnerManager.getRepository(CaseStepStatusEntity);

      const caseAssignmentRepository =
        queryRunnerManager.getRepository(CaseAssignmentEntity);

      const caseUserLevelRepository = queryRunnerManager.getRepository(
        CaseWorkflowUserLevelEntity,
      );

      const caseStepStatusResult = await caseStepStatusRepository.insert({
        case_id: caseId,
        case_group_level_id: caseGroupLevelId,
        case_user_level_id: caseUserLevelId,
        assigned_user_id: assignedUserId,
        step_status: CaseStepStatus.ACTIVE,
        previous_step_id: null,
      });

      const caseStepId = caseStepStatusResult.identifiers[0].id;

      await Promise.all([
        caseUserLevelRepository.update(caseUserLevelId, {
          latest_case_step_status_id: caseStepId,
        }),

        caseAssignmentRepository.insert({
          case_id: caseId,
          case_group_level_id: caseGroupLevelId,
          case_user_level_id: caseUserLevelId,
          assigned_group_id: groupId,
          assigned_user_id: assignedUserId ?? null,
          assignee_type:
            assignedRole === UserLevelRole.GROUP_ACTION
              ? CaseAsigneeType.GROUP
              : CaseAsigneeType.USER,
        }),
      ]);
    } catch (error) {
      logError('Error activating intial Group or User', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to activate intial Group or User',
          );
    }
  }
}
