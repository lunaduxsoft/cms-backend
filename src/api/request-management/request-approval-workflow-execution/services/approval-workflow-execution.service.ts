import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { DataSource } from 'typeorm';
import { ActiveRequestStepDto } from '../dto/active-request-step.dto';
import { ExecuteRequestStepDto } from '../dto/execute-request-step.dto';
import { ApprovalWorkflowUtilityService } from './workflow-handlers/approval-workflow-utility.service';
import { ForwardRequestStepHandler } from './step-handlers/forward-step-handler.service';
import { SendBackRequestStepHandler } from './step-handlers/send-back-step-handler.service';
import { ApprovalWorkflowProgressLoaderService } from './workflow-handlers/approval-workflow-loader.service';
import { Uuid } from 'src/common/types/common.type';
import { ApprovalLevelCta } from 'src/constants/enums/request-management/request.enum';
import { RecallStepHandler } from './step-handlers/recall-step-handler.service';
import { ApproveStepHandler } from './step-handlers/approve-step-handler.service';
import { ApprovalWorkflowProgressDto } from '../dto/approval-workflow-progress.dto';
import { plainToInstance } from 'class-transformer';
import { ActiveApprovalLevelDto } from '../dto/active-approval-level.dto';
import { SubmitRecalledStepHandler } from './step-handlers/submit-recalled-step-handler.service';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { RequestUpdatedEvent } from '../../request/events/request-updated.event';
import { SendBackToSubmitterStepHandler } from './step-handlers/send-back-to-submitter-step-handler.service';
import { RequestStepStatusDto } from '../dto/request-step-status.dto';

@Injectable()
export class ApprovalWorkflowExecutionService {
  private readonly logger = new Logger(ApprovalWorkflowExecutionService.name);

  constructor(
    private readonly approvalWorkflowUtilityService: ApprovalWorkflowUtilityService,
    private readonly recallStepHandler: RecallStepHandler,
    private readonly submitRecalledStepHandler: SubmitRecalledStepHandler,
    private readonly sendBacktoSubmitterStepHandler: SendBackToSubmitterStepHandler,
    private readonly forwardRequestStepHandler: ForwardRequestStepHandler,
    private readonly approveStepHandler: ApproveStepHandler,
    private readonly approvalWorkflowProgressLoaderService: ApprovalWorkflowProgressLoaderService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async executeRequestStep(
    tenantConnection: DataSource,
    executeRequestStep: ExecuteRequestStepDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const { request_step_id, cta_type } = executeRequestStep;

    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    const activeRequestStep: ActiveRequestStepDto =
      await this.approvalWorkflowUtilityService.loadActiveRequestStep(
        queryRunner.manager,
        request_step_id,
      );

    try {
      let userLevelIds: Uuid | Uuid[] | null = null;

      switch (cta_type) {
        case ApprovalLevelCta.RECALL:
          userLevelIds = await this.recallStepHandler.handleRecallStep(
            queryRunner.manager,
            activeRequestStep,
            executeRequestStep,
            user.id,
          );
          break;

        case ApprovalLevelCta.SUBMIT_RECALLED:
          await this.submitRecalledStepHandler.handleSubmitRecalledStep(
            queryRunner.manager,
            activeRequestStep,
            executeRequestStep,
            user.id,
          );
          break;

        case ApprovalLevelCta.SEND_BACK_TO_SUBMITTER:
          userLevelIds =
            await this.sendBacktoSubmitterStepHandler.handleSendBackToSubmitterStep(
              queryRunner.manager,
              activeRequestStep,
              executeRequestStep,
              user.id,
            );
          break;

        case ApprovalLevelCta.APPROVE_AND_FORWARD:
          userLevelIds = await this.forwardRequestStepHandler.handleForwardStep(
            queryRunner.manager,
            activeRequestStep,
            executeRequestStep,
            user.id,
          );
          break;

        case ApprovalLevelCta.APPROVE:
          await this.approveStepHandler.handleApproveStep(
            queryRunner.manager,
            activeRequestStep,
            executeRequestStep,
            user.id,
          );
          break;

        default:
          throw new BadRequestException(
            `Unknown ApprovalLevelCta: ${cta_type}`,
          );
      }

      await queryRunner.commitTransaction();
    } catch (error) {
      logError('Error executing Approval Workflow Step ', this.logger, error);
      await queryRunner.rollbackTransaction();

      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to execute Approval Workflow Step',
          );
    } finally {
      await queryRunner.release();
    }

    if (cta_type === ApprovalLevelCta.SUBMIT_RECALLED) {
      await this.eventEmitter.emitAsync(
        'request.submitted',
        new RequestUpdatedEvent(tenantConnection, activeRequestStep.request_id),
      );
    } else {
      await this.eventEmitter.emitAsync(
        'request.updated',
        new RequestUpdatedEvent(tenantConnection, activeRequestStep.request_id),
      );
    }

    return { message: 'Approval Workflow Step Executed Successfully' };
  }

  async getApprovalWorkflowProgress(
    tenantConnection: DataSource,
    requestId: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const workflowProgress =
        await this.approvalWorkflowProgressLoaderService.fetchApprovalWorkflowProgress(
          tenantConnection,
          requestId,
        );

      return {
        data: plainToInstance(ApprovalWorkflowProgressDto, workflowProgress, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      logError(`Error fetching Approval Worflow Progress`, this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to fetch Approval Worflow Progress',
          );
    }
  }

  async getActiveApprovalLevel(
    tenantConnection: DataSource,
    requestId: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const activeApprovalLevel =
        await this.approvalWorkflowProgressLoaderService.fetchActiveApprovalLevel(
          tenantConnection,
          requestId,
        );

      return {
        data: plainToInstance(ActiveApprovalLevelDto, activeApprovalLevel, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      logError(`Error fetching Active Approval Level`, this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to fetch Active Workflow Approval Level',
          );
    }
  }

  async getRequestStepStatus(
    tenantConnection: DataSource,
    requestId: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const requestSteps =
        await this.approvalWorkflowProgressLoaderService.fetchRequestStepStatus(
          tenantConnection,
          requestId,
        );

      return {
        data: plainToInstance(RequestStepStatusDto, requestSteps, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      logError(`Error fetching Approval Request Steps`, this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to fetch Approval Request Steps',
          );
    }
  }
}
