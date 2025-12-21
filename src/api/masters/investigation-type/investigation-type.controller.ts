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
import { InvestigationTypeService } from './investigation-type.service';
import { CreateInvestigationTypeDto } from './dto/create-investigation-type.dto';
import { InvestigationTypeListDto } from './dto/investigation-type-list.dto';
import { FileInterceptor } from '@nestjs/platform-express';
import { ExcelRowsPipe } from 'src/common/pipes/excel-rows.pipe';
import { InvestigationTypeBulkUploadRowDto } from './dto/investigation-type-bulk-upload.dto';
import { ValidatedExcelResultDto } from 'src/common/dto/validated-excel-result.dto';
import { TenantSchema } from 'src/utils/decorators/tenant-schema.decorator';

@ApiTags('investigation-type')
@Controller({ path: 'investigation-type' })
@UseGuards(JwtAuthenticationGuard)
@UseGuards(TenantAuthGuard)
export class InvestigationTypeController {
  constructor(
    private readonly investigationTypeService: InvestigationTypeService,
  ) {}

  @Post('bulk-upload')
  @UseInterceptors(FileInterceptor('file'))
  async bulkUploadInvestigationType(
    @TenantConnection() tenantConnection: DataSource,
    @TenantSchema() tenantSchema: string,
    @UploadedFile(new ExcelRowsPipe(InvestigationTypeBulkUploadRowDto))
    validated: ValidatedExcelResultDto<InvestigationTypeBulkUploadRowDto>,
    @User() user: MinimalUserDto,
  ) {
    await this.investigationTypeService.bulkUploadInvestigationType(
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
    @Body() createInvestigationType: CreateInvestigationTypeDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.investigationTypeService.create(
      tenantConnection,
      createInvestigationType,
      user,
    );
  }

  @Get()
  async getAll(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<InvestigationTypeListDto>> {
    return await this.investigationTypeService.getAll(
      tenantConnection,
      queryParam,
    );
  }

  @Get(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async getById(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.investigationTypeService.getById(tenantConnection, id);
  }

  @Get('dropdown/list')
  async getDropdown(
    @TenantConnection() tenantConnection: DataSource,
  ): Promise<CommonResponseDto> {
    return await this.investigationTypeService.getDropdown(tenantConnection);
  }

  @Put(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async update(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
    @Body() updateInvestigationType: CreateInvestigationTypeDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.investigationTypeService.update(
      tenantConnection,
      id,
      updateInvestigationType,
      user,
    );
  }

  @Patch('toggle-status')
  async toggleStatus(
    @TenantConnection() tenantConnection: DataSource,
    @Body() ids: StatusDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return this.investigationTypeService.toggleStatus(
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
    return this.investigationTypeService.softDelete(tenantConnection, id);
  }
}
