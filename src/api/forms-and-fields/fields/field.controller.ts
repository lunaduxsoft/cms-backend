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
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { Uuid } from 'src/common/types/common.type';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { User } from 'src/utils/decorators/user.decorator';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { StatusDto } from 'src/common/dto/toggle-status.dto';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { DataSource } from 'typeorm';
import { FieldService } from './services/field.service';
import { CreateFieldDto } from './dto/create-field.dto';
import { UpdateFieldDto } from './dto/update-field.dto';
import { FieldListDto } from './dto/field-list.dto';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { FileInterceptor } from '@nestjs/platform-express';
import { TenantSchema } from 'src/utils/decorators/tenant-schema.decorator';
import { ExcelRowsPipe } from 'src/common/pipes/excel-rows.pipe';
import { ValidatedExcelResultDto } from 'src/common/dto/validated-excel-result.dto';
import { FieldDropDownOptionsBulkUploadRowDto } from './dto/field-dropdown-options-bulk-upload.dto';
import { Permissions } from '../../rbac/decorators/permissions.decorator';
import { PermissionKey } from 'src/constants/enums/permission.enums';
import { FieldBulkUploadService } from './services/field-bulk-upload.service';
import { FieldDto } from './dto/field.dto';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { RbacGuard } from 'src/api/rbac/guards/rbac.guard';

@ApiTags('field')
@Controller({ path: 'field' })
@UseGuards(JwtAuthenticationGuard, TenantAuthGuard, RbacGuard)
export class FieldController {
  constructor(
    private readonly fieldService: FieldService,
    private readonly fieldBulkUploadService: FieldBulkUploadService,
  ) {}

  @Permissions(PermissionKey.MASTERS_MASTER_LIST_WRITE)
  @Post('bulk-upload/dropdown-options')
  @UseInterceptors(FileInterceptor('file'))
  async bulkUploadRole(
    @TenantConnection() tenantConnection: DataSource,
    @TenantSchema() tenantSchema: string,
    @UploadedFile(new ExcelRowsPipe(FieldDropDownOptionsBulkUploadRowDto))
    validated: ValidatedExcelResultDto<FieldDropDownOptionsBulkUploadRowDto>,
    @User() user: MinimalUserDto,
  ) {
    return await this.fieldBulkUploadService.bulkUploadFieldDropdownOptions(
      tenantConnection,
      tenantSchema,
      validated.validRows,
      validated.invalidRows,
      user,
    );
  }

  @Permissions(PermissionKey.MASTERS_MASTER_LIST_WRITE)
  @Post()
  async create(
    @TenantConnection() tenantConnection: DataSource,
    @Body() createField: CreateFieldDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.fieldService.create(tenantConnection, createField, user);
  }

  @ApiResponse({ type: FieldListDto })
  @Permissions(PermissionKey.MASTERS_MASTER_LIST_READ)
  @Get()
  async getAll(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<FieldListDto>> {
    return await this.fieldService.getAll(tenantConnection, queryParam);
  }

  @ApiResponse({ type: FieldDto })
  @Permissions(PermissionKey.MASTERS_MASTER_LIST_READ)
  @Get(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async getById(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.fieldService.getById(tenantConnection, id);
  }

  @Permissions(PermissionKey.MASTERS_MASTER_LIST_WRITE)
  @Put(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async update(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
    @Body() updateField: UpdateFieldDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.fieldService.update(
      tenantConnection,
      id,
      updateField,
      user,
    );
  }

  @Permissions(PermissionKey.MASTERS_MASTER_LIST_WRITE)
  @Patch('toggle-status')
  async toggleStatus(
    @TenantConnection() tenantConnection: DataSource,
    @Body() ids: StatusDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return this.fieldService.toggleFieldStatus(tenantConnection, ids, user);
  }

  @Permissions(PermissionKey.MASTERS_MASTER_LIST_WRITE)
  @Patch('toggle-status/field-option')
  async toggleFieldOptionStatus(
    @TenantConnection() tenantConnection: DataSource,
    @Body() ids: StatusDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return this.fieldService.toggleFieldOptionStatus(
      tenantConnection,
      ids,
      user,
    );
  }

  @Permissions(PermissionKey.MASTERS_MASTER_LIST_DELETE)
  @Delete(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async softDelete(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return this.fieldService.softDelete(tenantConnection, id);
  }

  @ApiResponse({ type: MinimalObjectDto })
  @Get('dropdown/list')
  async getDropdown(
    @TenantConnection() tenantConnection: DataSource,
  ): Promise<CommonResponseDto> {
    return await this.fieldService.getDropdown(tenantConnection);
  }
}
