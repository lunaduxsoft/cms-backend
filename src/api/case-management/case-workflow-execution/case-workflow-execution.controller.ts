import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  Param,
  ParseUUIDPipe,
  Patch,
} from '@nestjs/common';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { DataSource } from 'typeorm';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CaseWorkflowExecutionService } from './services/case-workflow-execution.service';
import { ExecuteCaseStepDto } from './dto/execute-step.dto';
import { Uuid } from 'src/common/types/common.type';
import { validateExecuteCaseStep } from './validator/cta-specific-validation.validator';
import { CaseWorkflowUserLevelService } from './services/workflow-handlers/case-workflow-user-level.service';
import { CaseWorkflowGroupLevelService } from './services/workflow-handlers/case-workflow-group-level.service';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { User } from 'src/utils/decorators/user.decorator';
import { AcceptCaseStepHandler } from './services/step-handlers/accept-case-step-handler.service';
import { ActiveGroupLevelProgressDto } from './dto/case-workflow-progress/active-group-level-progress.dto';
import { ViewWorkflowProgressDto } from './dto/case-workflow-progress/view-workflow-progress.dto';
import { CaseGroupLevelListDto } from './dto/case-group-level-list.dto';
import { CaseUserLevelListDto } from './dto/case-user-level/case-user-level-list.dto';
import { DirectUserAssignmentStepHandler } from './services/step-handlers/direct-user-assignment-handler.service';
import { DirectAssignUserDto } from './dto/direct-assign-user.dto';

@ApiTags()
@Controller()
@UseGuards(JwtAuthenticationGuard)
@UseGuards(TenantAuthGuard)
export class CaseWorkflowExecutionController {
  constructor(
    private readonly caseWorkflowExecutionService: CaseWorkflowExecutionService,
    private readonly caseWorkflowUserLevelService: CaseWorkflowUserLevelService,
    private readonly caseWorkflowGroupLevelService: CaseWorkflowGroupLevelService,
    private readonly acceptCaseStepHandler: AcceptCaseStepHandler,
    private readonly directUserAssignmentStepHandler: DirectUserAssignmentStepHandler,
  ) {}

  @ApiResponse({ type: ActiveGroupLevelProgressDto })
  @Get('view-workflow/active-group-level/:caseId')
  @ApiParam({ name: 'id', type: 'String' })
  async getActiveGroupLevelProgress(
    @TenantConnection() tenantConnection: DataSource,
    @Param('caseId', ParseUUIDPipe) caseId: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.caseWorkflowExecutionService.getActiveGroupLevelProgress(
      tenantConnection,
      caseId,
    );
  }

  @Post('execute-workflow-step')
  async executeCaseStep(
    @TenantConnection() tenantConnection: DataSource,
    @Body() executeCaseStep: ExecuteCaseStepDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const validatedexecuteCaseStep =
      await validateExecuteCaseStep(executeCaseStep);

    return await this.caseWorkflowExecutionService.executeCaseStep(
      tenantConnection,
      validatedexecuteCaseStep,
      user,
    );
  }

  @ApiResponse({ type: ViewWorkflowProgressDto })
  @Get('view-workflow/:caseId')
  @ApiParam({ name: 'id', type: 'String' })
  async getWorkflowProgress(
    @TenantConnection() tenantConnection: DataSource,
    @Param('caseId', ParseUUIDPipe) caseId: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.caseWorkflowExecutionService.getCaseWorkflowProgress(
      tenantConnection,
      caseId,
    );
  }

  @ApiResponse({ type: CaseGroupLevelListDto })
  @Get('workflow-group-level/:caseId')
  @ApiParam({ name: 'id', type: 'String' })
  async getCaseWorkflowGroupLevels(
    @TenantConnection() tenantConnection: DataSource,
    @Param('caseId', ParseUUIDPipe) caseId: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.caseWorkflowGroupLevelService.getCaseWorkflowGroupLevel(
      tenantConnection,
      caseId,
    );
  }

  @ApiResponse({ type: CaseUserLevelListDto })
  @Get('get-workflow-user-level/:caseGroupLevelId')
  @ApiParam({ name: 'id', type: 'String' })
  async getCaseWorkflowUserLevels(
    @TenantConnection() tenantConnection: DataSource,
    @Param('caseGroupLevelId', ParseUUIDPipe) caseGroupLevelId: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.caseWorkflowUserLevelService.getCaseWorkflowUserLevels(
      tenantConnection,
      caseGroupLevelId,
    );
  }

  @Patch('workflow/accept-case/:caseGroupLevelId')
  @ApiParam({ name: 'id', type: 'String' })
  async assignCase(
    @TenantConnection() tenantConnection: DataSource,
    @Param('caseGroupLevelId', ParseUUIDPipe) caseGroupLevelId: Uuid,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.acceptCaseStepHandler.handleAssignGroupStep(
      tenantConnection,
      caseGroupLevelId,
      user.id,
    );
  }

  @Post('direct-user-assignment')
  async directAssignUser(
    @TenantConnection() tenantConnection: DataSource,
    @Body() directUserAssignment: DirectAssignUserDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.caseWorkflowExecutionService.executeDirectUserAssignment(
      tenantConnection,
      directUserAssignment,
      user,
    );
  }
}
