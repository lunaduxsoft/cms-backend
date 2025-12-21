import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { ActiveCaseStepDto } from '../../dto/case-workflow-progress/case-active-step.dto';
import { ExecuteCaseStepDto } from '../../dto/execute-step.dto';
import { CaseStepStatusService } from '../case-step-status.service';
import {
  CaseAsigneeType,
  CaseStepStatus,
} from 'src/constants/enums/case-management/fraud-workflow.enums';
import { CaseWorkflowUtilityService } from '../workflow-handlers/case-workflow-utility.service';
import { CreateCaseStepLogDto } from 'src/api/case-management/case-audit-trail/dto/create-case-step-log.dto';
import { CaseAuditTrailService } from 'src/api/case-management/case-audit-trail/case-audit-trail.service';
import {
  ActionCategory,
  ActionType,
} from 'src/constants/enums/audit-trail.enums';
import { UserLevelCta } from 'src/constants/enums/case-management/fraud-workflow.enums';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { Uuid } from 'src/common/types/common.type';
import { CaseAssignmentEntity } from '../../../case/entities/case-assignment.entity';
import { CaseStepStatusEntity } from '../../entities/case-step-status.entity';
import { CaseWorkflowGroupLevelEntity } from 'src/api/case-management/case-workflow-manager/entities/case-workflow-group-level.entity';

@Injectable()
export class AssignGroupStepHandler {
  private readonly logger = new Logger(AssignGroupStepHandler.name);

  constructor(
    private readonly caseStepStatusService: CaseStepStatusService,
    private readonly caseWorkflowUtilityService: CaseWorkflowUtilityService,
    private readonly caseAuditTrailService: CaseAuditTrailService,
  ) {}

  async handleAssignGroupStep(
    queryRunnerManager: EntityManager,
    activeCaseStep: ActiveCaseStepDto,
    executeCaseStep: ExecuteCaseStepDto,
    userId: Uuid,
  ): Promise<void> {
    try {
      await this.caseStepStatusService.updateCaseStepStatus(
        queryRunnerManager,
        activeCaseStep.id,
        CaseStepStatus.COMPLETED,
      );

      await this.caseWorkflowUtilityService.updateCaseAssignment(
        queryRunnerManager,
        activeCaseStep.case_id,
        activeCaseStep.case_group_level_id,
        activeCaseStep.case_user_level_id,
      );

      await this.insertGroupCaseStepAndAssignment({
        queryRunnerManager,
        activeCaseStep,
        executeCaseStep: executeCaseStep,
      });

      // const userLevels: CaseUserLevelDto[] =
      //   await this.caseWorkflowUserLevelService.getUserInNextGroup(
      //     queryRunnerManager,
      //     activeCaseStep,
      //     executeCaseStep,
      //   );

      // const userLevelIds: Uuid[] = [];

      // for (const userLevel of userLevels) {
      //   await this.caseStepStatusService.insertCaseStep(
      //     queryRunnerManager,
      //     activeCaseStep,
      //     userLevel,
      //     CaseStepStatus.ACTIVE,
      //   );

      //   await this.caseWorkflowUtilityService.insertCaseAssignment({
      //     queryRunnerManager,
      //     caseId: activeCaseStep.case_id,
      //     userLevel: userLevel,
      //   });

      //   userLevelIds.push(userLevel.id);
      // }

      const remarkId = await this.caseWorkflowUtilityService.createCaseRemark(
        queryRunnerManager,
        activeCaseStep.case_id,
        executeCaseStep,
        userId,
      );

      const baseLog: CreateCaseStepLogDto = {
        case_id: activeCaseStep.case_id,
        action_category: ActionCategory.WORKFLOW,
        action_type: ActionType.GROUP_ASSIGNED,
        cta_type: UserLevelCta.ASSIGN_GROUP,
        performed_by_user_id: userId,
        assigned_to_user_id: executeCaseStep.assign_to_user_id,
        case_remark_id: remarkId,
      };

      if (executeCaseStep.case_status_id) {
        baseLog.case_status_id = executeCaseStep.case_status_id;
      }

      await this.caseAuditTrailService.createCaseStepLog(
        queryRunnerManager,
        baseLog,
      );

      // return userLevelIds;
    } catch (error) {
      logError('Error executing case step ', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to execute case step');
    }
  }

  private async insertGroupCaseStepAndAssignment({
    queryRunnerManager,
    activeCaseStep,
    executeCaseStep,
  }: {
    queryRunnerManager: EntityManager;
    activeCaseStep: ActiveCaseStepDto;
    executeCaseStep: ExecuteCaseStepDto;
  }): Promise<void> {
    try {
      const caseGroupLevelRepository = queryRunnerManager.getRepository(
        CaseWorkflowGroupLevelEntity,
      );
      const caseAsignmentRepository =
        queryRunnerManager.getRepository(CaseAssignmentEntity);

      const caseStepStatusRepository =
        queryRunnerManager.getRepository(CaseStepStatusEntity);

      const groupLevels = await caseGroupLevelRepository
        .createQueryBuilder('groupLevel')
        .select(['groupLevel.id', 'groupLevel.group_id'])
        .where('groupLevel.id IN (:...caseGroupLevelIds)', {
          caseGroupLevelIds: executeCaseStep.case_group_level_ids,
        })
        .getMany();

      if (!groupLevels.length) {
        throw new NotFoundException('No Case Group Levels Found');
      }

      for (const groupLevel of groupLevels) {
        const stepInsert = await caseStepStatusRepository.insert({
          case_id: activeCaseStep.case_id,
          case_group_level_id: groupLevel.id,
          case_user_level_id: null,
          assigned_user_id: null,
          previous_step_id: activeCaseStep.id,
          previous_assigned_user_id: activeCaseStep.assigned_user_id,
          step_status: CaseStepStatus.ACTIVE,
        });

        const newStepId = stepInsert.identifiers[0].id;

        await caseGroupLevelRepository.update(groupLevel.id, {
          latest_case_step_status_id: newStepId,
        });
      }

      const caseAssignment = groupLevels.map((groupLevel) => ({
        case_id: activeCaseStep.case_id,
        case_group_level_id: groupLevel.id,
        assignee_type: CaseAsigneeType.GROUP,
        assigned_group_id: groupLevel.group_id,
      }));

      await caseAsignmentRepository.insert(caseAssignment);
    } catch (error) {
      logError('Error creating case assignment for group', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to creating case assignment for group',
          );
    }
  }
}
