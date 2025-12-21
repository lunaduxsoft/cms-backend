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
import { Permissions } from 'src/api/rbac/decorators/permissions.decorator';
import { PermissionKey } from 'src/constants/enums/permission.enums';
import { RbacModule } from 'src/api/rbac/rbac.module';
import { RequestWorkflowSubmissionRuleService } from './services/request-workflow-submission.service';
import { RequestWorkflowSubmissionWriteService } from './services/request-workflow-submission-write.service';
import { CreateRequestWorkflowSubmissionRuleDto } from './dto/create-request-workflow-submission-rule.dto';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { UpdateRequestWorkflowSubmissionRuleDto } from './dto/update-request-workflow-submission-rule.dto';

@ApiTags('request-workflow-rules/submission')
@Controller({ path: 'request-workflow-rules/submission' })
@UseGuards(JwtAuthenticationGuard, TenantAuthGuard, RbacModule)
export class RequestWorkflowSubmissionRuleController {
  constructor(
    private readonly requestWorkflowSubmissionRuleService: RequestWorkflowSubmissionRuleService,
    private readonly requestWorkflowSubmissionWriteService: RequestWorkflowSubmissionWriteService,
  ) {}

  // @Permissions(PermissionKey.AUTOMATION_CASE_WORKFLOW_WRITE)
  @Post()
  async create(
    @TenantConnection() tenantConnection: DataSource,
    @Body() createData: CreateRequestWorkflowSubmissionRuleDto,
    @User() user: MinimalUserDto,
  ) {
    return await this.requestWorkflowSubmissionWriteService.createRequestSubmissionRule(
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
    return await this.requestWorkflowSubmissionRuleService.getAll(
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
    return await this.requestWorkflowSubmissionRuleService.getById(
      tenantConnection,
      id,
    );
  }

  // @Permissions(PermissionKey.AUTOMATION_CASE_WORKFLOW_WRITE)
  @Put(':id')
  async update(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
    @Body() updateData: UpdateRequestWorkflowSubmissionRuleDto,
    @User() user: MinimalUserDto,
  ) {
    return await this.requestWorkflowSubmissionWriteService.updateRequestSubmissionRule(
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
    return await this.requestWorkflowSubmissionRuleService.reorderRequestWorkflowSubmissionRule(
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
    return this.requestWorkflowSubmissionRuleService.toggleStatus(
      tenantConnection,
      ids,
      user,
    );
  }

  @Get('/fetch/placeholders')
  async getRequestSubmissionPlaceholders(): Promise<CommonResponseDto> {
    return await this.requestWorkflowSubmissionRuleService.getRequestSubmissionPlaceholders();
  }
}
