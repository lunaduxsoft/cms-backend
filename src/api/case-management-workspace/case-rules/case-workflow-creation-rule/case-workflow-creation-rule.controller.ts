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
import { CaseWorkflowCreationRuleService } from './services/case-workflow-creation.service';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { User } from 'src/utils/decorators/user.decorator';
import { DataSource } from 'typeorm';
import { CreateCaseWorkflowCreationRuleDto } from './dto/create-case-workflow-creation-rule.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { Uuid } from 'src/common/types/common.type';
import { UpdateCaseWorkflowCreationRuleDto } from './dto/update-case-workflow-creation-rule.dto';
import { CommonReorderDto } from 'src/common/dto/common-reorder.dto';
import { StatusDto } from 'src/common/dto/toggle-status.dto';
import { Permissions } from 'src/api/rbac/decorators/permissions.decorator';
import { PermissionKey } from 'src/constants/enums/permission.enums';
import { CaseWorkflowCreationWriteService } from './services/case-workflow-creation-write.service';
import { RbacModule } from 'src/api/rbac/rbac.module';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';

@ApiTags('case-workflow-rules/creation')
@Controller({ path: 'case-workflow-rules/creation' })
@UseGuards(JwtAuthenticationGuard, TenantAuthGuard, RbacModule)
export class CaseWorkFlowCreationRuleController {
  constructor(
    private readonly caseWorkflowCreationRuleService: CaseWorkflowCreationRuleService,
    private readonly caseWorkflowCreationWriteService: CaseWorkflowCreationWriteService,
  ) {}

  @Permissions(PermissionKey.AUTOMATION_CASE_WORKFLOW_WRITE)
  @Post()
  async create(
    @TenantConnection() tenantConnection: DataSource,
    @Body() createData: CreateCaseWorkflowCreationRuleDto,
    @User() user: MinimalUserDto,
  ) {
    return await this.caseWorkflowCreationWriteService.createCaseCreationRule(
      tenantConnection,
      createData,
      user,
    );
  }

  @Permissions(PermissionKey.AUTOMATION_CASE_WORKFLOW_READ)
  @Get()
  async getAllWorkflows(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParams: QueryParamOptionsDto,
  ): Promise<CommonResponseDto> {
    return await this.caseWorkflowCreationRuleService.getAll(
      tenantConnection,
      queryParams,
    );
  }

  @Permissions(PermissionKey.AUTOMATION_CASE_WORKFLOW_READ)
  @Get(':id')
  async getById(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.caseWorkflowCreationRuleService.getById(
      tenantConnection,
      id,
    );
  }

  @Permissions(PermissionKey.AUTOMATION_CASE_WORKFLOW_WRITE)
  @Put(':id')
  async update(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
    @Body() updateData: UpdateCaseWorkflowCreationRuleDto,
    @User() user: MinimalUserDto,
  ) {
    return await this.caseWorkflowCreationWriteService.updateCaseCreationRule(
      tenantConnection,
      id,
      updateData,
      user,
    );
  }

  @Permissions(PermissionKey.AUTOMATION_CASE_WORKFLOW_WRITE)
  @Put('/actions/reorder')
  async reorderWorkflows(
    @TenantConnection() tenantConnection: DataSource,
    @Body() reorderGroupLevel: CommonReorderDto,
    @User() user: MinimalUserDto,
  ) {
    return await this.caseWorkflowCreationRuleService.reorderCaseWorkflowCreationRule(
      tenantConnection,
      reorderGroupLevel,
      user,
    );
  }

  @Permissions(PermissionKey.AUTOMATION_CASE_WORKFLOW_WRITE)
  @Patch('toggle-status')
  async toggleStatus(
    @TenantConnection() tenantConnection: DataSource,
    @Body() ids: StatusDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return this.caseWorkflowCreationRuleService.toggleStatus(
      tenantConnection,
      ids,
      user,
    );
  }

  @Get('/fetch/placeholders')
  async getCaseCreationPlaceholders(): Promise<CommonResponseDto> {
    return await this.caseWorkflowCreationRuleService.getCaseCreationPlaceholders();
  }
}
