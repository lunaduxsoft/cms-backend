import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiResponse, ApiTags } from '@nestjs/swagger';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { SubmitStepHandler } from './services/step-handlers/submit-step-handler.service';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { User } from 'src/utils/decorators/user.decorator';
import { DataSource } from 'typeorm';
import { ExecuteRequestStepDto } from './dto/execute-request-step.dto';
import { ApprovalWorkflowExecutionService } from './services/approval-workflow-execution.service';
import { Uuid } from 'src/common/types/common.type';
import { ActiveApprovalLevelDto } from './dto/active-approval-level.dto';
import { ApprovalWorkflowProgressDto } from './dto/approval-workflow-progress.dto';
import { SubmitRequestDto } from './dto/submit-request.dto';
import { RequestStepStatusDto } from './dto/request-step-status.dto';

@ApiTags()
@Controller()
@UseGuards(JwtAuthenticationGuard, TenantAuthGuard)
export class ApprovalWorkflowExecutionController {
  constructor(
    private readonly submitStepHandler: SubmitStepHandler,
    private readonly approvalWorkflowExecutionService: ApprovalWorkflowExecutionService,
  ) {}

  @Post('submit-request')
  async createRequest(
    @TenantConnection() tenantConnection: DataSource,
    @Body() submitRequest: SubmitRequestDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.submitStepHandler.handleSubmitStep(
      tenantConnection,
      submitRequest,
      user,
    );
  }

  @ApiResponse({ type: ActiveApprovalLevelDto })
  @Get('approval-workflow/active-approval-level/:requestId')
  async getActiveGroupLevelProgress(
    @TenantConnection() tenantConnection: DataSource,
    @Param('requestId', ParseUUIDPipe) requestId: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.approvalWorkflowExecutionService.getActiveApprovalLevel(
      tenantConnection,
      requestId,
    );
  }

  @Post('execute-approval-workflow-step')
  async executeRequestStep(
    @TenantConnection() tenantConnection: DataSource,
    @Body() executeRequestStep: ExecuteRequestStepDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.approvalWorkflowExecutionService.executeRequestStep(
      tenantConnection,
      executeRequestStep,
      user,
    );
  }

  @ApiResponse({ type: ApprovalWorkflowProgressDto })
  @Get('view-approval-workflow/:requestId')
  async getWorkflowProgress(
    @TenantConnection() tenantConnection: DataSource,
    @Param('requestId', ParseUUIDPipe) requestId: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.approvalWorkflowExecutionService.getApprovalWorkflowProgress(
      tenantConnection,
      requestId,
    );
  }

  @ApiResponse({ type: RequestStepStatusDto })
  @Get('request-step-logs/:requestId')
  async getRequestSteps(
    @TenantConnection() tenantConnection: DataSource,
    @Param('requestId', ParseUUIDPipe) requestId: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.approvalWorkflowExecutionService.getRequestStepStatus(
      tenantConnection,
      requestId,
    );
  }
}
