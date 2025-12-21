import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiResponse, ApiTags } from '@nestjs/swagger';
import { Uuid } from 'src/common/types/common.type';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { User } from 'src/utils/decorators/user.decorator';
import { DataSource } from 'typeorm';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { WorkflowGroupLevelService } from './services/workflow-group-level.service';
import { ReorderWorkflowGroupDto } from './dto/reorder-workflow-groups.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { CreateWorkflowGroupDto } from './dto/create-workflow-groups.dto';
import { Permissions } from 'src/api/rbac/decorators/permissions.decorator';
import { PermissionKey } from 'src/constants/enums/permission.enums';
import { WorkflowGroupConfigDto } from './dto/workflow-group-config.dto';
import { WorkflowGroupLevelConfigService } from './services/workflow-group-config.service';
import { RbacGuard } from 'src/api/rbac/guards/rbac.guard';

@ApiTags('workflow/group-level')
@Controller({ path: 'workflow/group-level' })
@UseGuards(JwtAuthenticationGuard, TenantAuthGuard, RbacGuard)
export class WorkFlowGroupLevelController {
  constructor(
    private readonly workflowGroupLevelService: WorkflowGroupLevelService,
    private readonly workflowGroupLevelConfigService: WorkflowGroupLevelConfigService,
  ) {}

  @Permissions(PermissionKey.AUTOMATION_FRAUD_WORKFLOW_WRITE)
  @Post()
  async createGroupLevel(
    @TenantConnection() tenantConnection: DataSource,
    @Body() createGroup: CreateWorkflowGroupDto,
    @User() user: MinimalUserDto,
  ) {
    return await this.workflowGroupLevelService.createGroupLevel(
      tenantConnection,
      createGroup,
      user,
    );
  }

  @Permissions(PermissionKey.AUTOMATION_FRAUD_WORKFLOW_WRITE)
  @Put('/reorder')
  async reorderGroupLevel(
    @TenantConnection() tenantConnection: DataSource,
    @Body() reorderGroupLevel: ReorderWorkflowGroupDto,
    @User() user: MinimalUserDto,
  ) {
    return await this.workflowGroupLevelService.reorderGroups(
      tenantConnection,
      reorderGroupLevel,
      user,
    );
  }

  @ApiResponse({ type: WorkflowGroupConfigDto })
  @Permissions(PermissionKey.AUTOMATION_FRAUD_WORKFLOW_READ)
  @Get('/config/:groupLevelId')
  async getById(
    @TenantConnection() tenantConnection: DataSource,
    @Param('groupLevelId', ParseUUIDPipe) groupLevelId: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.workflowGroupLevelConfigService.getGroupLevelConfig(
      tenantConnection,
      groupLevelId,
    );
  }

  @Permissions(PermissionKey.AUTOMATION_FRAUD_WORKFLOW_WRITE)
  @Patch('/update-config/:groupLevelId')
  async updateGroupLevelConfig(
    @TenantConnection() tenantConnection: DataSource,
    @Body() configData: WorkflowGroupConfigDto,
    @Param('groupLevelId', ParseUUIDPipe) groupLevelId: Uuid,
    @User() user: MinimalUserDto,
  ) {
    return await this.workflowGroupLevelConfigService.manageGroupLevelConfig(
      tenantConnection,
      configData,
      groupLevelId,
      user,
    );
  }

  @Permissions(PermissionKey.AUTOMATION_FRAUD_WORKFLOW_DELETE)
  @Delete(':id')
  async delete(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return this.workflowGroupLevelService.deleteGroupLevel(
      tenantConnection,
      id,
    );
  }
}
