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
import { Uuid } from 'src/common/types/common.type';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { User } from 'src/utils/decorators/user.decorator';
import { StatusDto } from 'src/common/dto/toggle-status.dto';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { DataSource } from 'typeorm';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { FormFieldDependencyService } from './form-field-dependency.service';
import { CreateFormFieldDependencyDto } from './dto/create-form-field-dependency.dto';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { FormFieldDependencyListDto } from './dto/form-field-dependency-list.dto';
import { UpdateFormFieldDependencyDto } from './dto/update-form-field-dependency.dto';
import { FormFieldDependencyDto } from './dto/form-field-dependency.dto';

@ApiTags('form-field-dependency')
@Controller({ path: 'form-field-dependency' })
@UseGuards(JwtAuthenticationGuard)
@UseGuards(TenantAuthGuard)
export class FormFieldDependencyController {
  constructor(
    private readonly formFieldDependencyService: FormFieldDependencyService,
  ) {}

  @Post()
  async create(
    @TenantConnection() tenantConnection: DataSource,
    @Body() createData: CreateFormFieldDependencyDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.formFieldDependencyService.createFormFieldDependency(
      tenantConnection,
      createData,
      user,
    );
  }

  @ApiResponse({ type: FormFieldDependencyListDto })
  @Get('/formId/:id')
  async getAll(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) formId: Uuid,
    @Query() queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<FormFieldDependencyListDto>> {
    return await this.formFieldDependencyService.getAll(
      tenantConnection,
      formId,
      queryParam,
    );
  }

  @ApiResponse({ type: FormFieldDependencyDto })
  @Get(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async getById(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.formFieldDependencyService.getById(tenantConnection, id);
  }

  @Put(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async update(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
    @Body() updateData: UpdateFormFieldDependencyDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.formFieldDependencyService.updateFormFieldDependency(
      tenantConnection,
      id,
      updateData,
      user,
    );
  }

  @Patch('toggle-status')
  async toggleStatus(
    @TenantConnection() tenantConnection: DataSource,
    @Body() ids: StatusDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return this.formFieldDependencyService.toggleStatus(
      tenantConnection,
      ids,
      user,
    );
  }

  @Delete(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async softDelete(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return this.formFieldDependencyService.delete(tenantConnection, id);
  }
}
