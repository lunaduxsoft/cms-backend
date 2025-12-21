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
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { Uuid } from 'src/common/types/common.type';
import { FormRuleService } from './services/form-rules.service';
import { CreateFormRulesDto } from './dto/create-form-rules.dto';
import { UpdateFormRulesDto } from './dto/update-form-rules.dto';
import { StatusDto } from 'src/common/dto/toggle-status.dto';
import { CommonReorderDto } from 'src/common/dto/common-reorder.dto';
import { FormInputInterface } from '../../common/interface/form-input.interface';
import { Permissions } from 'src/api/rbac/decorators/permissions.decorator';
import { PermissionKey } from 'src/constants/enums/permission.enums';
import { FormRuleDto } from './dto/form-rules.dto';
import { FormRuleListDto } from './dto/form-rules-list.dto';
import { FormRuleTriggerService } from './services/form-rule-trigger.service';
import { FormRulesWriteService } from './services/form-rules-write.service';
import { RbacGuard } from '../rbac/guards/rbac.guard';

@ApiTags('form-rules')
@Controller({ path: 'form-rules' })
@UseGuards(JwtAuthenticationGuard, TenantAuthGuard, RbacGuard)
export class FormRulesController {
  constructor(
    private readonly formRuleService: FormRuleService,
    private readonly formRuleTriggerService: FormRuleTriggerService,
    private readonly formRulesWriteService: FormRulesWriteService,
  ) {}

  @Post('resolve')
  async triggerRule(
    @TenantConnection() tenantConnection: DataSource,
    @Body() formInput: FormInputInterface,
    @Query('isQuickAdd') isQuickAdd: boolean,
  ): Promise<CommonResponseDto> {
    return await this.formRuleTriggerService.triggerFormRule(
      tenantConnection,
      formInput,
      isQuickAdd,
    );
  }

  @Permissions(PermissionKey.AUTOMATION_FORM_RULES_WRITE)
  @Post()
  async create(
    @TenantConnection() tenantConnection: DataSource,
    @Body() createFormRules: CreateFormRulesDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.formRulesWriteService.createFormRules(
      tenantConnection,
      createFormRules,
      user,
    );
  }

  @ApiResponse({ type: FormRuleListDto })
  @Permissions(PermissionKey.AUTOMATION_FORM_RULES_READ)
  @Get()
  async getAll(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParams: QueryParamOptionsDto,
  ): Promise<CommonResponseDto> {
    return await this.formRuleService.getAll(queryParams, tenantConnection);
  }

  @ApiResponse({ type: FormRuleDto })
  @Permissions(PermissionKey.AUTOMATION_FORM_RULES_READ)
  @Get(':id')
  async getbyId(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) workflowGroupId: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.formRuleService.getById(
      tenantConnection,
      workflowGroupId,
    );
  }

  @Permissions(PermissionKey.AUTOMATION_FORM_RULES_WRITE)
  @Put('update/:id')
  async update(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) formRuleId: Uuid,
    @Body() updateFormRules: UpdateFormRulesDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.formRulesWriteService.updateFormRules(
      tenantConnection,
      formRuleId,
      updateFormRules,
      user,
    );
  }

  @Permissions(PermissionKey.AUTOMATION_FORM_RULES_WRITE)
  @Put('/reorder')
  async reorderFormRules(
    @TenantConnection() tenantConnection: DataSource,
    @Body() reorderGroupLevel: CommonReorderDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.formRulesWriteService.reorderFormRules(
      tenantConnection,
      reorderGroupLevel,
      user,
    );
  }

  @Permissions(PermissionKey.AUTOMATION_FORM_RULES_WRITE)
  @Patch('toggle-status')
  async toggleStatus(
    @TenantConnection() tenantConnection: DataSource,
    @Body() ids: StatusDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return this.formRuleService.toggleStatus(tenantConnection, ids, user);
  }

  @Get('form-rules-filter')
  async getUserLevelCtas(): Promise<CommonResponseDto> {
    return await this.formRuleService.getFormRulesFilter();
  }
}
