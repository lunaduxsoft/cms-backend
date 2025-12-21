import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { CaseAuditTrailService } from 'src/api/case-management/case-audit-trail/case-audit-trail.service';
import { EntityManager } from 'typeorm/entity-manager/EntityManager';
import { ActiveCaseStepDto } from '../../dto/case-workflow-progress/case-active-step.dto';
import { ExecuteCaseStepDto } from '../../dto/execute-step.dto';
import { CaseWorkflowUtilityService } from '../workflow-handlers/case-workflow-utility.service';
import { CreateCaseStepLogDto } from 'src/api/case-management/case-audit-trail/dto/create-case-step-log.dto';
import {
  ActionCategory,
  ActionType,
} from 'src/constants/enums/audit-trail.enums';
import { UserLevelCta } from 'src/constants/enums/case-management/fraud-workflow.enums';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { Uuid } from 'src/common/types/common.type';

@Injectable()
export class ReassignStepHandler {
  private readonly logger = new Logger(ReassignStepHandler.name);

  constructor(
    private readonly caseWorkflowUtilityService: CaseWorkflowUtilityService,
    private readonly caseAuditTrailService: CaseAuditTrailService,
  ) {}

  async handleReassign(
    queryRunnerManager: EntityManager,
    activeCaseStep: ActiveCaseStepDto,
    executeCaseStep: ExecuteCaseStepDto,
    userId: Uuid,
  ): Promise<Uuid[]> {
    try {
      await this.caseWorkflowUtilityService.replaceAssignedUser(
        queryRunnerManager,
        executeCaseStep,
      );

      const remarkId = await this.caseWorkflowUtilityService.createCaseRemark(
        queryRunnerManager,
        activeCaseStep.case_id,
        executeCaseStep,
        userId,
      );

      const forwardLog: CreateCaseStepLogDto = {
        case_id: activeCaseStep.case_id,
        action_category: ActionCategory.WORKFLOW,
        action_type: ActionType.REASSIGNED,
        cta_type: UserLevelCta.REASSIGN,
        performed_by_user_id: userId,
        assigned_to_user_id: executeCaseStep.assign_to_user_id,
        case_remark_id: remarkId,
      };

      await this.caseAuditTrailService.createCaseStepLog(
        queryRunnerManager,
        forwardLog,
      );

      return [executeCaseStep.case_user_level_id];
    } catch (error) {
      logError('Error executing user reassignment', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to execute user reassignment',
          );
    }
  }
}
