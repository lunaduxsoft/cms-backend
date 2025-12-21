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
import { ApiParam, ApiTags } from '@nestjs/swagger';
import { User } from 'src/utils/decorators/user.decorator';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { StatusDto } from 'src/common/dto/toggle-status.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { DataSource } from 'typeorm';
import { FormTypeService } from './services/form-type.service';
import { FormTypeListDto } from './dto/form-type-list.dto';
import { UpdateFormTypeDto } from './dto/update-form-type.dto';
import { CreateFormTypeDto } from './dto/create-form-type.dto';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { FileInterceptor } from '@nestjs/platform-express';
import { ExcelRowsPipe } from 'src/common/pipes/excel-rows.pipe';
import { FormTypeBulkUploadRowDto } from './dto/form-type-bulk-upload.dto';
import { ValidatedExcelResultDto } from 'src/common/dto/validated-excel-result.dto';
import { TenantSchema } from 'src/utils/decorators/tenant-schema.decorator';
import { Permissions } from '../../rbac/decorators/permissions.decorator';
import { PermissionKey } from 'src/constants/enums/permission.enums';
import { FormTypeBulkUploadService } from './services/form-type-upload.service';
import { ProductKeyFilterDto } from 'src/common/dto/product-key-filter.dto';
import { FormTypeUtilsService } from './services/form-type-utils.service';
import { ProductKeyParamOptionsDto } from 'src/common/dto/product-key-query-options.dto.';
import { RbacGuard } from 'src/api/rbac/guards/rbac.guard';

@ApiTags('form-type')
@Controller({ path: 'form-type' })
@UseGuards(JwtAuthenticationGuard, TenantAuthGuard, RbacGuard)
export class FormTypeController {
  constructor(
    private readonly formTypeService: FormTypeService,
    private readonly formTypeBulkUploadService: FormTypeBulkUploadService,
    private readonly formTypeUtilsService: FormTypeUtilsService,
  ) {}

  @Permissions(PermissionKey.MASTERS_MASTER_LIST_WRITE)
  @Post('bulk-upload')
  @UseInterceptors(FileInterceptor('file'))
  async bulkUploadFormType(
    @TenantConnection() tenantConnection: DataSource,
    @TenantSchema() tenantSchema: string,
    @UploadedFile(new ExcelRowsPipe(FormTypeBulkUploadRowDto))
    validated: ValidatedExcelResultDto<FormTypeBulkUploadRowDto>,
    @User() user: MinimalUserDto,
  ) {
    await this.formTypeBulkUploadService.bulkUploadFormType(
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
    @Body() createData: CreateFormTypeDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.formTypeService.create(
      tenantConnection,
      createData,
      user,
    );
  }

  @Permissions(PermissionKey.MASTERS_MASTER_LIST_READ)
  @Get()
  async getAll(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParam: ProductKeyParamOptionsDto,
  ): Promise<OffsetPaginatedDto<FormTypeListDto>> {
    return await this.formTypeService.getAll(tenantConnection, queryParam);
  }

  @Permissions(PermissionKey.MASTERS_MASTER_LIST_READ)
  @Get(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async getById(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.formTypeService.getById(tenantConnection, id);
  }

  @Permissions(PermissionKey.MASTERS_MASTER_LIST_WRITE)
  @Put(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async update(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
    @Body() updateData: UpdateFormTypeDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.formTypeService.update(
      tenantConnection,
      id,
      updateData,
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
    return this.formTypeService.toggleStatus(tenantConnection, ids, user);
  }

  @Permissions(PermissionKey.MASTERS_MASTER_LIST_DELETE)
  @Delete(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async softDelete(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return this.formTypeService.softDelete(tenantConnection, id);
  }

  @Get('dropdown/list')
  async getDropdown(
    @TenantConnection() tenantConnection: DataSource,
    @Query() productKeyQueryParam: ProductKeyFilterDto,
  ): Promise<CommonResponseDto> {
    return await this.formTypeUtilsService.getDropdown(
      tenantConnection,
      productKeyQueryParam,
    );
  }

  @Get('get-forms/list')
  async getAllForms(
    @TenantConnection() tenantConnection: DataSource,
    @Query() productKeyQueryParam: ProductKeyFilterDto,
  ): Promise<CommonResponseDto> {
    return await this.formTypeUtilsService.getAllForms(
      tenantConnection,
      productKeyQueryParam,
    );
  }
}
