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
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CreateFormFieldCopyDownDto } from './dto/create-form-field-copy-down.dto';
import { FormFieldCopyDownListDto } from './dto/form-field-copy-down.dto-list.dto';
import { UpdateFormFieldCopyDownDto } from './dto/update-form-field-copy-down.dto';
import { FormFieldCopyDownService } from './form-field-copy-down.service';
import { FormFieldCopyDownDto } from './dto/form-field-copy-down.dto';

@ApiTags('form-field-copy-down')
@Controller({ path: 'form-field-copy-down' })
@UseGuards(JwtAuthenticationGuard)
@UseGuards(TenantAuthGuard)
export class FormFieldCopyDownController {
  constructor(
    private readonly formFieldCopyDownService: FormFieldCopyDownService,
  ) {}

  @Post()
  async create(
    @TenantConnection() tenantConnection: DataSource,
    @Body() createData: CreateFormFieldCopyDownDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.formFieldCopyDownService.create(
      tenantConnection,
      createData,
      user,
    );
  }

  @ApiResponse({ type: FormFieldCopyDownListDto })
  @Get('/formId/:id')
  async getAll(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) formId: Uuid,
    @Query() queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<FormFieldCopyDownListDto>> {
    return await this.formFieldCopyDownService.getAll(
      tenantConnection,
      formId,
      queryParam,
    );
  }

  @ApiResponse({ type: FormFieldCopyDownDto })
  @Get(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async getById(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.formFieldCopyDownService.getById(tenantConnection, id);
  }

  @Put(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async update(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
    @Body() updateData: UpdateFormFieldCopyDownDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.formFieldCopyDownService.update(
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
    return this.formFieldCopyDownService.toggleStatus(
      tenantConnection,
      ids,
      user,
    );
  }

  @Get('get-validation-rules')
  async getValidationRules(): Promise<CommonResponseDto> {
    return await this.formFieldCopyDownService.getValidationRules();
  }

  @Delete(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async delete(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return this.formFieldCopyDownService.delete(tenantConnection, id);
  }
}
