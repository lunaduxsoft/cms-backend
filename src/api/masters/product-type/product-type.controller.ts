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
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { DataSource } from 'typeorm';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { ProductTypeService } from './product-type.service';
import { CreateProductTypeDto } from './dto/create-product-type.dto';
import { ProductTypeListDto } from './dto/product-type-list.dto';
import { UpdateProductTypeDto } from './dto/update-product-type.dto';
import { FileInterceptor } from '@nestjs/platform-express';
import { ExcelRowsPipe } from 'src/common/pipes/excel-rows.pipe';
import { ProductTypeBulkUploadRowDto } from './dto/product-type-bulk-upload.dto';
import { ValidatedExcelResultDto } from 'src/common/dto/validated-excel-result.dto';
import { TenantSchema } from 'src/utils/decorators/tenant-schema.decorator';
import { PermissionKey } from 'src/constants/enums/permission.enums';
import { Permissions } from '../../rbac/decorators/permissions.decorator';
import { RbacGuard } from 'src/api/rbac/guards/rbac.guard';

@ApiTags('product-type')
@Controller({ path: 'product-type' })
@UseGuards(JwtAuthenticationGuard, TenantAuthGuard, RbacGuard)
export class ProductTypeController {
  constructor(private readonly productTypeService: ProductTypeService) {}

  @Permissions(PermissionKey.MASTERS_PRODUCT_TYPE_WRITE)
  @Post('bulk-upload')
  @UseInterceptors(FileInterceptor('file'))
  async bulkUploadProductType(
    @TenantConnection() tenantConnection: DataSource,
    @TenantSchema() tenantSchema: string,
    @UploadedFile(new ExcelRowsPipe(ProductTypeBulkUploadRowDto))
    validated: ValidatedExcelResultDto<ProductTypeBulkUploadRowDto>,
    @User() user: MinimalUserDto,
  ) {
    await this.productTypeService.bulkUploadProductType(
      tenantConnection,
      tenantSchema,
      validated.validRows,
      validated.invalidRows,
      user,
    );
  }

  @Permissions(PermissionKey.MASTERS_PRODUCT_TYPE_WRITE)
  @Post()
  async create(
    @TenantConnection() tenantConnection: DataSource,
    @Body() createProductType: CreateProductTypeDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.productTypeService.create(
      tenantConnection,
      createProductType,
      user,
    );
  }

  @Permissions(PermissionKey.MASTERS_PRODUCT_TYPE_READ)
  @Get()
  async getAll(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<ProductTypeListDto>> {
    return await this.productTypeService.getAll(tenantConnection, queryParam);
  }

  @Permissions(PermissionKey.MASTERS_PRODUCT_TYPE_READ)
  @Get(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async getById(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.productTypeService.getById(tenantConnection, id);
  }

  @Permissions(PermissionKey.MASTERS_PRODUCT_TYPE_WRITE)
  @Put(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async update(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
    @Body() updateProductType: UpdateProductTypeDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.productTypeService.update(
      tenantConnection,
      id,
      updateProductType,
      user,
    );
  }

  @Permissions(PermissionKey.MASTERS_PRODUCT_TYPE_WRITE)
  @Patch('toggle-status')
  async toggleStatus(
    @TenantConnection() tenantConnection: DataSource,
    @Body() ids: StatusDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return this.productTypeService.toggleStatus(tenantConnection, ids, user);
  }

  @Permissions(PermissionKey.MASTERS_PRODUCT_TYPE_DELETE)
  @Delete(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async softDelete(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return this.productTypeService.softDelete(tenantConnection, id);
  }

  @Get('dropdown/list')
  async getDropdown(
    @TenantConnection() tenantConnection: DataSource,
  ): Promise<CommonResponseDto> {
    return await this.productTypeService.getDropdown(tenantConnection);
  }
}
