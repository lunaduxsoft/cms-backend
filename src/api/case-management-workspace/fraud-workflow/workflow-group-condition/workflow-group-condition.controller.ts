import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiResponse, ApiTags } from '@nestjs/swagger';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { WorkflowGroupConditionService } from './workflow-group-condition.service';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { User } from 'src/utils/decorators/user.decorator';
import { DataSource } from 'typeorm';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { ManageWorkflowGroupConditionDto } from './dto/manage-workflow-group-condition.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { Uuid } from 'src/common/types/common.type';
import { Permissions } from 'src/api/rbac/decorators/permissions.decorator';
import { PermissionKey } from 'src/constants/enums/permission.enums';
import { WorkflowGroupConditionListDto } from './dto/workflow-group-condition-list.dto';
import { RbacGuard } from 'src/api/rbac/guards/rbac.guard';

@ApiTags('workflows/set-group-condition')
@Controller({ path: 'workflows/set-group-condition' })
@UseGuards(JwtAuthenticationGuard, TenantAuthGuard, RbacGuard)
export class WorkflowGroupConditionController {
  constructor(
    private readonly workflowGroupConditionService: WorkflowGroupConditionService,
  ) {}

  @Permissions(PermissionKey.AUTOMATION_FRAUD_WORKFLOW_WRITE)
  @Post()
  async create(
    @TenantConnection() tenantConnection: DataSource,
    @Body() manageGroupCondition: ManageWorkflowGroupConditionDto,
    @User() user: MinimalUserDto,
  ) {
    return await this.workflowGroupConditionService.manageWorkflowGroupCondition(
      tenantConnection,
      manageGroupCondition,
      user,
    );
  }

  @ApiResponse({ type: WorkflowGroupConditionListDto })
  @Permissions(PermissionKey.AUTOMATION_FRAUD_WORKFLOW_READ)
  @Get(':id')
  async getAllGroupConditions(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) workflowGroupId: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.workflowGroupConditionService.getAllGroupConditions(
      tenantConnection,
      workflowGroupId,
    );
  }

  @Permissions(PermissionKey.AUTOMATION_FRAUD_WORKFLOW_WRITE)
  @Put()
  async update(
    @TenantConnection() tenantConnection: DataSource,
    @Body() manageGroupCondition: ManageWorkflowGroupConditionDto,
    @User() user: MinimalUserDto,
  ) {
    return await this.workflowGroupConditionService.manageWorkflowGroupCondition(
      tenantConnection,
      manageGroupCondition,
      user,
    );
  }
}
