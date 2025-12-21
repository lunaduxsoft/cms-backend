import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiResponse, ApiTags } from '@nestjs/swagger';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { User } from 'src/utils/decorators/user.decorator';
import { DataSource } from 'typeorm';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { Uuid } from 'src/common/types/common.type';
import { CommonReorderDto } from 'src/common/dto/common-reorder.dto';
import { StatusDto } from 'src/common/dto/toggle-status.dto';
import { ApprovalWorkflowService } from './services/approval-workflow.service';
import { ApprovalWorkflowWriteService } from './services/approval-workflow-write.service';
import { CreateApprovalWorkflowDto } from './dto/ create-approval-workflow.dto';
import { UpdateApprovalWorkflowDto } from './dto/update-approval-workflow.dto';
import { ApprovalWorkflowDto } from './dto/approval-workflow.dto';
import { ApprovalWorkflowListDto } from './dto/approval-workflow-list.dto';
import { Permissions } from 'src/api/rbac/decorators/permissions.decorator';
import { PermissionKey } from 'src/constants/enums/permission.enums';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';

@ApiTags('approval-workflow')
@Controller({ path: 'approval-workflow' })
@UseGuards(JwtAuthenticationGuard, TenantAuthGuard)
export class ApprovalWorkFlowController {
  constructor(
    private readonly approvalWorkflowService: ApprovalWorkflowService,
    private readonly approvalWorkflowWriteService: ApprovalWorkflowWriteService,
  ) {}

  //   @Permissions(PermissionKey.AUTOMATION_CASE_WORKFLOW_WRITE)
  @Post()
  async create(
    @TenantConnection() tenantConnection: DataSource,
    @Body() createData: CreateApprovalWorkflowDto,
    @User() user: MinimalUserDto,
  ) {
    return await this.approvalWorkflowWriteService.createApprovalWorkflow(
      tenantConnection,
      createData,
      user,
    );
  }

  //   @Permissions(PermissionKey.AUTOMATION_CASE_WORKFLOW_READ)
  @ApiResponse({ type: ApprovalWorkflowListDto })
  @Get()
  async getAllWorkflows(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParams: QueryParamOptionsDto,
  ): Promise<CommonResponseDto> {
    return await this.approvalWorkflowService.getAll(
      tenantConnection,
      queryParams,
    );
  }

  //   @Permissions(PermissionKey.AUTOMATION_CASE_WORKFLOW_READ)
  @ApiResponse({ type: ApprovalWorkflowDto })
  @Get(':approvalWorkflowId')
  async getById(
    @TenantConnection() tenantConnection: DataSource,
    @Param('approvalWorkflowId', ParseUUIDPipe) approvalWorkflowId: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.approvalWorkflowService.getById(
      tenantConnection,
      approvalWorkflowId,
    );
  }

  //   @Permissions(PermissionKey.AUTOMATION_CASE_WORKFLOW_WRITE)
  @Put(':approvalWorkflowId')
  async update(
    @TenantConnection() tenantConnection: DataSource,
    @Param('approvalWorkflowId', ParseUUIDPipe) approvalWorkflowId: Uuid,
    @Body() updateData: UpdateApprovalWorkflowDto,
    @User() user: MinimalUserDto,
  ) {
    return await this.approvalWorkflowWriteService.updateApprovalWorkflow(
      tenantConnection,
      approvalWorkflowId,
      updateData,
      user,
    );
  }

  //   @Permissions(PermissionKey.AUTOMATION_CASE_WORKFLOW_WRITE)
  @Put('/actions/reorder')
  async reorderWorkflows(
    @TenantConnection() tenantConnection: DataSource,
    @Body() reorderWorkflow: CommonReorderDto,
    @User() user: MinimalUserDto,
  ) {
    return await this.approvalWorkflowService.reorderApprovalWorkflow(
      tenantConnection,
      reorderWorkflow,
      user,
    );
  }

  //   @Permissions(PermissionKey.AUTOMATION_CASE_WORKFLOW_WRITE)
  @Patch('toggle-status')
  async toggleStatus(
    @TenantConnection() tenantConnection: DataSource,
    @Body() ids: StatusDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return this.approvalWorkflowService.toggleStatus(
      tenantConnection,
      ids,
      user,
    );
  }

  @Get('get-approver-type')
  async getUserLevelCtas(): Promise<CommonResponseDto> {
    return await this.approvalWorkflowService.getApproverTypes();
  }
}
