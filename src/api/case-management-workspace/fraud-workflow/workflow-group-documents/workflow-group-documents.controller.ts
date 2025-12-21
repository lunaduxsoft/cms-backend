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
import { CreateWorkflowGroupDocumentDto } from './dto/create-workflow-group-documents.dto';
import { WorkflowGroupDocumentService } from './workflow-group-documents.service';
import { Permissions } from 'src/api/rbac/decorators/permissions.decorator';
import { PermissionKey } from 'src/constants/enums/permission.enums';
import { WorkflowGroupDoucmentDto } from './dto/workflow-group-document-list.dto';
import { StatusDto } from 'src/common/dto/toggle-status.dto';
import { RbacGuard } from 'src/api/rbac/guards/rbac.guard';

@ApiTags('workflows/set-group-document')
@Controller({ path: 'workflows/set-group-document' })
@UseGuards(JwtAuthenticationGuard, TenantAuthGuard, RbacGuard)
export class WorkflowGroupDocumentController {
  constructor(
    private readonly workflowGroupDocumentService: WorkflowGroupDocumentService,
  ) {}

  @Permissions(PermissionKey.AUTOMATION_FRAUD_WORKFLOW_WRITE)
  @Post()
  async create(
    @TenantConnection() tenantConnection: DataSource,
    @Body() createGroupDocument: CreateWorkflowGroupDocumentDto,
    @User() user: MinimalUserDto,
  ) {
    return await this.workflowGroupDocumentService.create(
      tenantConnection,
      createGroupDocument,
      user,
    );
  }

  @ApiResponse({ type: WorkflowGroupDoucmentDto })
  @Get(':id')
  async getAllGroupDocuments(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParams: QueryParamOptionsDto,
    @Param('id', ParseUUIDPipe) workflowGroupId: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.workflowGroupDocumentService.getAllGroupDocuments(
      queryParams,
      tenantConnection,
      workflowGroupId,
    );
  }

  @Permissions(PermissionKey.AUTOMATION_FRAUD_WORKFLOW_DELETE)
  @Patch('toggle-mandatory-status')
  async toggleMandatoryStatus(
    @TenantConnection() tenantConnection: DataSource,
    @Body() ids: StatusDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return this.workflowGroupDocumentService.toggleMandatoryStatus(
      tenantConnection,
      ids,
      user,
    );
  }

  @Permissions(PermissionKey.AUTOMATION_FRAUD_WORKFLOW_DELETE)
  @Patch('toggle-active-status')
  async toggleActiveStatus(
    @TenantConnection() tenantConnection: DataSource,
    @Body() ids: StatusDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return this.workflowGroupDocumentService.toggleActiveStatus(
      tenantConnection,
      ids,
      user,
    );
  }

  @Permissions(PermissionKey.AUTOMATION_FRAUD_WORKFLOW_DELETE)
  @Delete(':id')
  async delete(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return this.workflowGroupDocumentService.deleteGroupDocument(
      tenantConnection,
      id,
    );
  }
}
