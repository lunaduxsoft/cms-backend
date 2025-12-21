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
import { InvestigationStageService } from './investigation-stage.service';
import { CreateInvestigationStageDto } from './dto/create-investigation-stage.dto';
import { InvestigationStageListDto } from './dto/investigation-stage-list.dto';
import { UpdateInvestigationStageDto } from './dto/update-investigation-stage.dto';
import { FileInterceptor } from '@nestjs/platform-express';
import { ExcelRowsPipe } from 'src/common/pipes/excel-rows.pipe';
import { InvestigationStageBulkUploadRowDto } from './dto/investigation-stage-bulk-upload.dto';
import { ValidatedExcelResultDto } from 'src/common/dto/validated-excel-result.dto';
import { TenantSchema } from 'src/utils/decorators/tenant-schema.decorator';

@ApiTags('investigation-stage')
@Controller({ path: 'investigation-stage' })
@UseGuards(JwtAuthenticationGuard)
@UseGuards(TenantAuthGuard)
export class InvestigationStageController {
  constructor(
    private readonly investigationStageService: InvestigationStageService,
  ) {}

  @Post('bulk-upload')
  @UseInterceptors(FileInterceptor('file'))
  async bulkUploadInvestigationStage(
    @TenantConnection() tenantConnection: DataSource,
    @TenantSchema() tenantSchema: string,
    @UploadedFile(new ExcelRowsPipe(InvestigationStageBulkUploadRowDto))
    validated: ValidatedExcelResultDto<InvestigationStageBulkUploadRowDto>,
    @User() user: MinimalUserDto,
  ) {
    await this.investigationStageService.bulkUploadInvestigationStage(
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
    @Body() createInvestigationStage: CreateInvestigationStageDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.investigationStageService.create(
      tenantConnection,
      createInvestigationStage,
      user,
    );
  }

  @Get()
  async getAll(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<InvestigationStageListDto>> {
    return await this.investigationStageService.getAll(
      tenantConnection,
      queryParam,
    );
  }

  @Get('dropdown/list')
  async getDropdown(
    @TenantConnection() tenantConnection: DataSource,
  ): Promise<CommonResponseDto> {
    return await this.investigationStageService.getDropdown(tenantConnection);
  }

  @Get(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async getById(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.investigationStageService.getById(tenantConnection, id);
  }

  @Put(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async update(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
    @Body() updateInvestigationStage: UpdateInvestigationStageDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.investigationStageService.update(
      tenantConnection,
      id,
      updateInvestigationStage,
      user,
    );
  }

  @Patch('toggle-status')
  async toggleStatus(
    @TenantConnection() tenantConnection: DataSource,
    @Body() ids: StatusDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return this.investigationStageService.toggleStatus(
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
    return this.investigationStageService.softDelete(tenantConnection, id);
  }
}
