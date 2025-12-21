import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  Query,
  UseGuards,
  Put,
  ParseUUIDPipe,
  Patch,
  Delete,
} from '@nestjs/common';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { DataSource } from 'typeorm';
import { FormService } from './services/form.service';
import { User } from 'src/utils/decorators/user.decorator';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { Uuid } from 'src/common/types/common.type';
import { UpdateFormDto } from './dto/update-form.dto';
import { CreateFormDto } from './dto/create-form.dto';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { StatusDto } from 'src/common/dto/toggle-status.dto';
import { Permissions } from '../../rbac/decorators/permissions.decorator';
import { PermissionKey } from 'src/constants/enums/permission.enums';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { ApiParam, ApiResponse } from '@nestjs/swagger';
import { FormListDto } from './dto/form-list.dto';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { FormDto } from './dto/form.dto';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { ProductKeyFilterDto } from 'src/common/dto/product-key-filter.dto';
import { FormUtilsService } from './services/form-utils.service';
import { RbacGuard } from 'src/api/rbac/guards/rbac.guard';
import { FormQueryParamOptions } from 'src/common/dto/form-query-param-options.dto';

@Controller('forms')
@UseGuards(JwtAuthenticationGuard, TenantAuthGuard, RbacGuard)
export class FormController {
  constructor(
    private readonly formService: FormService,
    private readonly formUtilsService: FormUtilsService,
  ) {}

  @Permissions(PermissionKey.MASTERS_FORMS_AND_FIELDS_WRITE)
  @Post()
  async createForm(
    @TenantConnection() tenantConnection: DataSource,
    @Body() createFormData: CreateFormDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.formService.createForm(
      tenantConnection,
      createFormData,
      user,
    );
  }

  @ApiResponse({ type: FormListDto })
  @Permissions(PermissionKey.MASTERS_FORMS_AND_FIELDS_READ)
  @Get()
  async getAllForms(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParams: FormQueryParamOptions,
  ): Promise<OffsetPaginatedDto<FormListDto>> {
    return await this.formService.getAll(tenantConnection, queryParams);
  }

  @ApiResponse({ type: FormDto })
  @Permissions(PermissionKey.MASTERS_FORMS_AND_FIELDS_READ)
  @Get(':id')
  async getFormById(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.formService.getById(tenantConnection, id);
  }

  @Permissions(PermissionKey.MASTERS_FORMS_AND_FIELDS_WRITE)
  @Put(':id')
  async updateForm(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
    @Body() updateForm: UpdateFormDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.formService.updateForm(
      tenantConnection,
      id,
      updateForm,
      user,
    );
  }

  @Permissions(PermissionKey.MASTERS_FORMS_AND_FIELDS_WRITE)
  @Patch('toggle-status')
  async toggleStatus(
    @TenantConnection() tenantConnection: DataSource,
    @Body() ids: StatusDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return this.formService.toggleStatus(tenantConnection, ids, user);
  }

  @ApiResponse({ type: MinimalObjectDto })
  @Get('dropdown/list')
  async getDropdown(
    @TenantConnection() tenantConnection: DataSource,
    @Query() productKeyQueryParam: ProductKeyFilterDto,
  ): Promise<CommonResponseDto> {
    return await this.formUtilsService.getDropdown(
      tenantConnection,
      productKeyQueryParam,
    );
  }

  @Get('form-type/:formTypeId')
  async getFormsByFormType(
    @TenantConnection() tenantConnection: DataSource,
    @Param('formTypeId', ParseUUIDPipe) formTypeId: Uuid,
    @Query() productKeyQueryParam: ProductKeyFilterDto,
  ): Promise<CommonResponseDto> {
    return await this.formUtilsService.getFormsByFormTypeId(
      tenantConnection,
      formTypeId,
      productKeyQueryParam,
    );
  }

  @Permissions(PermissionKey.TEAMS_ROLES_DELETE)
  @Delete(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async delete(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return this.formService.delete(tenantConnection, id);
  }
}
