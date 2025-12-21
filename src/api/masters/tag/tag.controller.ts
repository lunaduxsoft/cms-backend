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
import { CreateTagDto } from './dto/create-tag.dto';
import { TagService } from './tag.service';
import { TagListDto } from './dto/tag-list.dto';
import { UpdateTagDto } from './dto/update-tag.dto';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { FileInterceptor } from '@nestjs/platform-express';
import { ExcelRowsPipe } from 'src/common/pipes/excel-rows.pipe';
import { TagBulkUploadRowDto } from './dto/tag-bulk-upload.dto';
import { ValidatedExcelResultDto } from 'src/common/dto/validated-excel-result.dto';
import { TenantSchema } from 'src/utils/decorators/tenant-schema.decorator';

@ApiTags('tag')
@Controller({ path: 'tag' })
@UseGuards(JwtAuthenticationGuard)
@UseGuards(TenantAuthGuard)
export class TagController {
  constructor(private readonly tagService: TagService) {}

  @Post('bulk-upload')
  @UseInterceptors(FileInterceptor('file'))
  async bulkUploadTag(
    @TenantConnection() tenantConnection: DataSource,
    @TenantSchema() tenantSchema: string,
    @UploadedFile(new ExcelRowsPipe(TagBulkUploadRowDto))
    validated: ValidatedExcelResultDto<TagBulkUploadRowDto>,
    @User() user: MinimalUserDto,
  ) {
    await this.tagService.bulkUploadTag(
      tenantConnection,
      tenantSchema,
      validated.validRows,
      validated.invalidRows,
      user,
    );
  }

  @Post()
  async create(
    @TenantConnection() tenantConnection: DataSource,
    @Body() createData: CreateTagDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.tagService.create(tenantConnection, createData, user);
  }

  @Get()
  async getAll(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<TagListDto>> {
    return await this.tagService.getAll(tenantConnection, queryParam);
  }

  @Get('dropdown/list')
  async getDropdown(
    @TenantConnection() tenantConnection: DataSource,
  ): Promise<CommonResponseDto> {
    return await this.tagService.getDropdown(tenantConnection);
  }

  @Get(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async getById(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.tagService.getById(tenantConnection, id);
  }

  @Put(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async update(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
    @Body() updateData: UpdateTagDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.tagService.update(tenantConnection, id, updateData, user);
  }

  @Patch('toggle-status')
  async toggleStatus(
    @TenantConnection() tenantConnection: DataSource,
    @Body() ids: StatusDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return this.tagService.toggleStatus(tenantConnection, ids, user);
  }

  @Delete(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async softDelete(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return this.tagService.softDelete(tenantConnection, id);
  }
}
