import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { CaseAuditTrailService } from 'src/api/case-management/case-audit-trail/case-audit-trail.service';
import { CaseStepStatusService } from '../case-step-status.service';
import { CaseWorkflowUtilityService } from '../workflow-handlers/case-workflow-utility.service';
import { CreateCaseStepLogDto } from 'src/api/case-management/case-audit-trail/dto/create-case-step-log.dto';
import {
  ActionCategory,
  ActionType,
} from 'src/constants/enums/audit-trail.enums';
import { CaseStepStatus } from 'src/constants/enums/case-management/fraud-workflow.enums';
import { UserLevelCta } from 'src/constants/enums/case-management/fraud-workflow.enums';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { EntityManager } from 'typeorm';
import { ActiveCaseStepDto } from '../../dto/case-workflow-progress/case-active-step.dto';
import { ExecuteCaseStepDto } from '../../dto/execute-step.dto';
import { CaseStepStatusEntity } from '../../entities/case-step-status.entity';
import { Uuid } from 'src/common/types/common.type';

@Injectable()
export class ForwardOutsideWorkflowStepHandler {
  private readonly logger = new Logger(ForwardOutsideWorkflowStepHandler.name);

  constructor(
    private readonly caseStepStatusService: CaseStepStatusService,
    private readonly caseWorkflowUtilityService: CaseWorkflowUtilityService,
    private readonly caseAuditTrailService: CaseAuditTrailService,
  ) {}

  //   async manageFowardOutsideWorkflow(
  //     queryRunnerManager: EntityManager,
  //     activeCaseStep: ActiveCaseStepDto,
  //     executeCaseStep: ExecuteCaseStepDto,
  //     userId: Uuid,
  //   ) {
  //     try {
  //       await this.caseWorkflowUtilityService.validateDocumentUpload(
  //         queryRunnerManager,
  //         activeCaseStep.case_group_level_id,
  //       );

  //       await this.caseStepStatusService.updateCaseStepStatus(
  //         queryRunnerManager,
  //         activeCaseStep.id,
  //         CaseStepStatus.COMPLETED,
  //       );

  //       const caseStepStatusRepository =
  //         queryRunnerManager.getRepository(CaseStepStatusEntity);

  //       await caseStepStatusRepository.insert({
  //         case_id: activeCaseStep.case_id,
  //         assigned_user_id: executeCaseStep.assign_to_user_id,
  //         previous_step_id: activeCaseStep.id,
  //         previous_assigned_user_id: activeCaseStep.assigned_user_id,
  //         step_status: CaseStepStatus.ACTIVE,
  //       });

  //       const remarkId = await this.caseWorkflowUtilityService.createCaseRemark(
  //         queryRunnerManager,
  //         activeCaseStep.case_id,
  //         executeCaseStep,
  //         userId,
  //       );

  //       const forwardLog: CreateCaseStepLogDto = {
  //         case_id: activeCaseStep.case_id,
  //         performed_by_user_id: activeCaseStep.assigned_user_id,
  //         action_category: ActionCategory.WORKFLOW,
  //         action_type: ActionType.FORWARDED_OUTSIDE_WORKFLOW,
  //         cta_type: UserLevelCta.FORWARD_OUTSIDE_WORKFLOW,
  //         case_remark_id: remarkId,
  //       };

  //       if (executeCaseStep.case_status_id) {
  //         forwardLog.case_status_id = executeCaseStep.case_status_id;
  //       }

  //       await this.caseAuditTrailService.createCaseStepLog(
  //         queryRunnerManager,
  //         forwardLog,
  //       );
  //     } catch (error) {
  //       logError('Error executing next group level step ', this.logger, error);
  //       throw error instanceof HttpException
  //         ? error
  //         : new InternalServerErrorException(
  //             'Failed to execute next group level step',
  //           );
  //     }
  //   }
}
