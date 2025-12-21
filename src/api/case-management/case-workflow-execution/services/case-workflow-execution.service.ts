import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { ExecuteCaseStepDto } from '../dto/execute-step.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { CaseWorkflowUtilityService } from './workflow-handlers/case-workflow-utility.service';
import { ActiveCaseStepDto } from '../dto/case-workflow-progress/case-active-step.dto';
import { plainToInstance } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';
import { ActiveGroupLevelProgressDto } from '../dto/case-workflow-progress/active-group-level-progress.dto';
import { CaseWorkflowProgressLoaderService } from './loader-service/case-workflow-progress-loader.service';
import { ViewWorkflowProgressDto } from '../dto/case-workflow-progress/view-workflow-progress.dto';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { UserLevelCta } from 'src/constants/enums/case-management/fraud-workflow.enums';
import { AssignUserStepHandler } from './step-handlers/assign-user-step-handler.service';
import { AssignGroupStepHandler } from './step-handlers/assign-group-step-handler.service';
import { ForwardStepHandler } from './step-handlers/forward-step-handler.service';
import { SendBackStepHandler } from './step-handlers/send-back-step-handler.service';
import { PushToNextDepartmentStepHandler } from './step-handlers/push-next-department-step-handler.service';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CaseTatService } from 'src/api/case-management/case-tat/case-tat.service';
import { CaseUpdatedEvent } from '../../case/events/case-updated.event';
import { DirectAssignUserDto } from '../dto/direct-assign-user.dto';
import { DirectUserAssignmentStepHandler } from './step-handlers/direct-user-assignment-handler.service';
import { ReassignStepHandler } from './step-handlers/reassign-step-handler.service';

@Injectable()
export class CaseWorkflowExecutionService {
  private readonly logger = new Logger(CaseWorkflowExecutionService.name);

  constructor(
    private readonly assignGroupStepHandler: AssignGroupStepHandler,
    private readonly assignUserStepHandler: AssignUserStepHandler,
    private readonly forwardStepHandler: ForwardStepHandler,
    private readonly sendBackStepHandler: SendBackStepHandler,
    private readonly pushToNextDepartmentStepHandler: PushToNextDepartmentStepHandler,
    private readonly reassignStepHandler: ReassignStepHandler,
    private readonly caseWorkflowProgressLoaderService: CaseWorkflowProgressLoaderService,
    private readonly eventEmitter: EventEmitter2,
    private readonly caseTatService: CaseTatService,
    private readonly directUserAssignmentStepHandler: DirectUserAssignmentStepHandler,
  ) {}

  async executeCaseStep(
    tenantConnection: DataSource,
    executeCaseStep: ExecuteCaseStepDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    const { case_step_id, cta_type } = executeCaseStep;
    let activeCaseStep: ActiveCaseStepDto;
    try {
      activeCaseStep =
        await this.caseWorkflowProgressLoaderService.loadActiveCaseStep(
          queryRunner.manager,
          case_step_id,
        );

      let userLevelIds: Uuid | Uuid[] | null = null;

      switch (cta_type) {
        case UserLevelCta.ASSIGN_GROUP:
          await this.assignGroupStepHandler.handleAssignGroupStep(
            queryRunner.manager,
            activeCaseStep,
            executeCaseStep,
            user.id,
          );
          break;

        case UserLevelCta.ASSIGN_USER:
          userLevelIds = await this.assignUserStepHandler.handleAssignUser(
            queryRunner.manager,
            activeCaseStep,
            executeCaseStep,
            user.id,
          );
          break;

        case UserLevelCta.SEND_FOR_APPROVAL:
        case UserLevelCta.APPROVE_AND_FORWARD:
          userLevelIds = await this.forwardStepHandler.handleForwardStep(
            queryRunner.manager,
            activeCaseStep,
            executeCaseStep,
            user.id,
          );
          break;

        case UserLevelCta.SEND_BACK:
          userLevelIds = await this.sendBackStepHandler.handleSendBackStep(
            queryRunner.manager,
            activeCaseStep,
            executeCaseStep,
            user.id,
          );
          break;

        case UserLevelCta.APPROVE_AND_PUSH_TO_NEXT_DEPARTMENT:
          userLevelIds =
            await this.pushToNextDepartmentStepHandler.handlePushToNextDepartment(
              queryRunner.manager,
              activeCaseStep,
              executeCaseStep,
              user.id,
            );
          break;

        case UserLevelCta.REASSIGN:
          userLevelIds = await this.reassignStepHandler.handleReassign(
            queryRunner.manager,
            activeCaseStep,
            executeCaseStep,
            user.id,
          );
          break;

        default:
          throw new BadRequestException(`Unknown UserLevelCta: ${cta_type}`);
      }

      await this.caseTatService.evaluateCaseTat(
        queryRunner.manager,
        activeCaseStep.case_id,
        userLevelIds,
        executeCaseStep?.case_sub_status_id,
        executeCaseStep?.case_tat_action_date,
        executeCaseStep?.tat_due_date,
      );

      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError('Error executing workflow step ', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to execute workflow step');
    } finally {
      await queryRunner.release();
    }

    await this.eventEmitter.emitAsync(
      'case.updated',
      new CaseUpdatedEvent(tenantConnection, activeCaseStep.case_id),
    );

    return { message: 'Workflow Step Executed Successfully' };
  }

  async getCaseWorkflowProgress(
    tenantConnection: DataSource,
    caseId: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const workflowProgress =
        await this.caseWorkflowProgressLoaderService.fetchWorkflowProgress(
          tenantConnection,
          caseId,
        );

      return {
        data: plainToInstance(ViewWorkflowProgressDto, workflowProgress, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      logError(
        `Error fetching Case Worflow Progress with ID ${caseId}`,
        this.logger,
        error,
      );
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to fetch Case Worflow Progress',
          );
    }
  }

  async getActiveGroupLevelProgress(
    tenantConnection: DataSource,
    caseId: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const caseWorkflowProgress =
        await this.caseWorkflowProgressLoaderService.fetchActiveGroupLevels(
          tenantConnection,
          caseId,
        );

      return {
        data: plainToInstance(
          ActiveGroupLevelProgressDto,
          caseWorkflowProgress,
          {
            excludeExtraneousValues: true,
          },
        ),
      };
    } catch (error) {
      logError(
        `Error fetching Active Workflow Group Level with ID ${caseId}`,
        this.logger,
        error,
      );
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to fetch Active Workflow Group Level',
          );
    }
  }

  async executeDirectUserAssignment(
    tenantConnection: DataSource,
    directUserAssignment: DirectAssignUserDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      await this.directUserAssignmentStepHandler.directAssignUser(
        tenantConnection,
        directUserAssignment,
        user,
      );
    } catch (error) {
      logError('Error executing user assignment ', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to execute user assignment');
    }

    await this.eventEmitter.emitAsync(
      'case.updated',
      new CaseUpdatedEvent(tenantConnection, directUserAssignment.case_id),
    );

    return { message: 'User Assigned' };
  }
}
