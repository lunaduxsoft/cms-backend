import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiResponse, ApiTags } from '@nestjs/swagger';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { User } from 'src/utils/decorators/user.decorator';
import { DataSource } from 'typeorm';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { Uuid } from 'src/common/types/common.type';
import { WorkflowGroupDefaultCtaService } from './workflow-group-default-cta.service';
import { CreateWorkflowGroupDefaultCtaDto } from './dto/create-workflow-group-default-cta.dto';
import { Permissions } from 'src/api/rbac/decorators/permissions.decorator';
import { PermissionKey } from 'src/constants/enums/permission.enums';
import { WorkflowGroupDefaultCtaListDto } from './dto/workflow-group-default-cta-list.dto';
import { RbacGuard } from 'src/api/rbac/guards/rbac.guard';

@ApiTags('workflows/set-group-default-cta')
@Controller({ path: 'workflows/group-default-cta' })
@UseGuards(JwtAuthenticationGuard, TenantAuthGuard, RbacGuard)
export class WorkflowGroupDefaultCtaController {
  constructor(
    private readonly workflowGroupDefaultCtaService: WorkflowGroupDefaultCtaService,
  ) {}

  @Permissions(PermissionKey.AUTOMATION_FRAUD_WORKFLOW_WRITE)
  @Post()
  async create(
    @TenantConnection() tenantConnection: DataSource,
    @Body() createGroupDocument: CreateWorkflowGroupDefaultCtaDto,
    @User() user: MinimalUserDto,
  ) {
    return await this.workflowGroupDefaultCtaService.create(
      tenantConnection,
      createGroupDocument,
      user,
    );
  }

  @ApiResponse({ type: WorkflowGroupDefaultCtaListDto })
  @Permissions(PermissionKey.AUTOMATION_FRAUD_WORKFLOW_READ)
  @Get('group/:id')
  async getAllGroupDocuments(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParams: QueryParamOptionsDto,
    @Param('id', ParseUUIDPipe) workflowGroupId: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.workflowGroupDefaultCtaService.getAllDefaultCta(
      queryParams,
      tenantConnection,
      workflowGroupId,
    );
  }

  @Permissions(PermissionKey.AUTOMATION_FRAUD_WORKFLOW_DELETE)
  @Delete('group/:id')
  async delete(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return this.workflowGroupDefaultCtaService.deleteGroupDefaultCta(
      tenantConnection,
      id,
    );
  }

  @Get('get-group-level-cta')
  async getUserLevelCtas(): Promise<CommonResponseDto> {
    return await this.workflowGroupDefaultCtaService.getGroupDefaultCta();
  }
}
