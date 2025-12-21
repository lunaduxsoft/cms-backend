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
import { WorkflowService } from './workflow.service';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { DataSource } from 'typeorm';
import { CreateWorkflowDto } from './dto/create-workflow.dto';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { User } from 'src/utils/decorators/user.decorator';
import { UpdateWorkflowDto } from './dto/update-workflow.dto';
import { Uuid } from 'src/common/types/common.type';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { StatusDto } from 'src/common/dto/toggle-status.dto';
import { CommonReorderDto } from 'src/common/dto/common-reorder.dto';
import { Permissions } from 'src/api/rbac/decorators/permissions.decorator';
import { PermissionKey } from 'src/constants/enums/permission.enums';
import { WorkflowDto } from './dto/workflow.dto';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { RbacGuard } from 'src/api/rbac/guards/rbac.guard';

@ApiTags('workflows')
@Controller({ path: 'workflows' })
@UseGuards(JwtAuthenticationGuard, TenantAuthGuard, RbacGuard)
export class WorkFlowController {
  constructor(private readonly workflowService: WorkflowService) {}

  @Permissions(PermissionKey.AUTOMATION_FRAUD_WORKFLOW_WRITE)
  @Post()
  async create(
    @TenantConnection() tenantConnection: DataSource,
    @Body() createData: CreateWorkflowDto,
    @User() user: MinimalUserDto,
  ) {
    return await this.workflowService.createWorkflow(
      tenantConnection,
      createData,
      user,
    );
  }

  @ApiResponse({ type: WorkflowDto })
  @Permissions(PermissionKey.AUTOMATION_FRAUD_WORKFLOW_READ)
  @Get()
  async getAllWorkflows(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParams: QueryParamOptionsDto,
  ): Promise<CommonResponseDto> {
    return await this.workflowService.getAll(tenantConnection, queryParams);
  }

  @ApiResponse({ type: WorkflowDto })
  @Permissions(PermissionKey.AUTOMATION_FRAUD_WORKFLOW_READ)
  @Get(':id')
  async getById(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.workflowService.getById(tenantConnection, id);
  }

  @Permissions(PermissionKey.AUTOMATION_FRAUD_WORKFLOW_WRITE)
  @Put(':id')
  async update(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
    @Body() updateData: UpdateWorkflowDto,
    @User() user: MinimalUserDto,
  ) {
    return await this.workflowService.updateWorkflow(
      tenantConnection,
      id,
      updateData,
      user,
    );
  }

  @Permissions(PermissionKey.AUTOMATION_FRAUD_WORKFLOW_WRITE)
  @Put('/actions/reorder')
  async reorderWorkflows(
    @TenantConnection() tenantConnection: DataSource,
    @Body() reorderGroupLevel: CommonReorderDto,
    @User() user: MinimalUserDto,
  ) {
    return await this.workflowService.reorderWorkflows(
      tenantConnection,
      reorderGroupLevel,
      user,
    );
  }

  @Permissions(PermissionKey.AUTOMATION_FRAUD_WORKFLOW_WRITE)
  @Patch('toggle-status')
  async toggleStatus(
    @TenantConnection() tenantConnection: DataSource,
    @Body() ids: StatusDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return this.workflowService.toggleStatus(tenantConnection, ids, user);
  }
}
