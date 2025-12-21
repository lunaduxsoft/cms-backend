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
import { ApiTags } from '@nestjs/swagger';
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
import { RequestWorkflowUpdateRuleService } from './services/request-workflow-update-rule.service';
import { CreateRequestWorkflowUpdateRuleDto } from './dto/create-request-workflow-update-rule.dto';
import { UpdateRequestWorkflowUpdateRuleDto } from './dto/update-request-workflow-update-rule.dto';
import { Permissions } from 'src/api/rbac/decorators/permissions.decorator';
import { PermissionKey } from 'src/constants/enums/permission.enums';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { RbacGuard } from 'src/api/rbac/guards/rbac.guard';
import { RequestWorkflowUpdateWriteService } from './services/request-workflow-update-rule-write.service';

@ApiTags('request-workflow-rules/update')
@Controller({ path: 'request-workflow-rules/update' })
@UseGuards(JwtAuthenticationGuard, TenantAuthGuard, RbacGuard)
export class RequestWorkflowUpdateRuleController {
  constructor(
    private readonly requestWorkflowUpdateRuleService: RequestWorkflowUpdateRuleService,
    private readonly requestWorkflowUpdateWriteService: RequestWorkflowUpdateWriteService,
  ) {}

  // @Permissions(PermissionKey.AUTOMATION_CASE_WORKFLOW_WRITE)
  @Post()
  async create(
    @TenantConnection() tenantConnection: DataSource,
    @Body() createData: CreateRequestWorkflowUpdateRuleDto,
    @User() user: MinimalUserDto,
  ) {
    return await this.requestWorkflowUpdateWriteService.createRequestUpdateRule(
      tenantConnection,
      createData,
      user,
    );
  }

  // @Permissions(PermissionKey.AUTOMATION_CASE_WORKFLOW_READ)
  @Get()
  async getAllWorkflows(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParams: QueryParamOptionsDto,
  ): Promise<CommonResponseDto> {
    return await this.requestWorkflowUpdateRuleService.getAll(
      tenantConnection,
      queryParams,
    );
  }

  // @Permissions(PermissionKey.AUTOMATION_CASE_WORKFLOW_READ)
  @Get(':id')
  async getById(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.requestWorkflowUpdateRuleService.getById(
      tenantConnection,
      id,
    );
  }

  // @Permissions(PermissionKey.AUTOMATION_CASE_WORKFLOW_WRITE)
  @Put(':id')
  async update(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
    @Body() updateData: UpdateRequestWorkflowUpdateRuleDto,
    @User() user: MinimalUserDto,
  ) {
    return await this.requestWorkflowUpdateWriteService.updateRequestUpdateRule(
      tenantConnection,
      id,
      updateData,
      user,
    );
  }

  // @Permissions(PermissionKey.AUTOMATION_CASE_WORKFLOW_WRITE)
  @Put('/actions/reorder')
  async reorderWorkflows(
    @TenantConnection() tenantConnection: DataSource,
    @Body() reorderGroupLevel: CommonReorderDto,
    @User() user: MinimalUserDto,
  ) {
    return await this.requestWorkflowUpdateWriteService.reorderRequestWorkflowUpdateRule(
      tenantConnection,
      reorderGroupLevel,
      user,
    );
  }

  // @Permissions(PermissionKey.AUTOMATION_CASE_WORKFLOW_WRITE)
  @Patch('toggle-status')
  async toggleStatus(
    @TenantConnection() tenantConnection: DataSource,
    @Body() ids: StatusDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return this.requestWorkflowUpdateRuleService.toggleStatus(
      tenantConnection,
      ids,
      user,
    );
  }

  @Get('placeholders/get')
  async getRequestWorkflowPlaceholders(): Promise<CommonResponseDto> {
    return await this.requestWorkflowUpdateRuleService.getRequestWorkflowPlaceholders();
  }
}
