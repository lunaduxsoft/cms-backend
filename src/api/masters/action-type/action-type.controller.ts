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
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { ActionTypeService } from './action-type.service';
import { CreateActionTypeDto } from './dto/create-action-type.dto';
import { ActionTypeListDto } from './dto/action-type-list.dto';
import { FileInterceptor } from '@nestjs/platform-express';
import { ExcelRowsPipe } from 'src/common/pipes/excel-rows.pipe';
import { ActionTypeBulkUploadRowDto } from './dto/action-type-bulk-upload.dto';
import { ValidatedExcelResultDto } from 'src/common/dto/validated-excel-result.dto';
import { TenantSchema } from 'src/utils/decorators/tenant-schema.decorator';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
@ApiTags('action-type')
@Controller({ path: 'action-type' })
@UseGuards(JwtAuthenticationGuard)
@UseGuards(TenantAuthGuard)
export class ActionTypeController {
  constructor(private readonly actionTypeService: ActionTypeService) {}

  @Post('bulk-upload')
  @UseInterceptors(FileInterceptor('file'))
  async bulkUploadActionType(
    @TenantConnection() tenantConnection: DataSource,
    @TenantSchema() tenantSchema: string,
    @UploadedFile(new ExcelRowsPipe(ActionTypeBulkUploadRowDto))
    validated: ValidatedExcelResultDto<ActionTypeBulkUploadRowDto>,
    @User() user: MinimalUserDto,
  ) {
    await this.actionTypeService.bulkUploadActionType(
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
    @Body() createActionType: CreateActionTypeDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.actionTypeService.create(
      tenantConnection,
      createActionType,
      user,
    );
  }

  @Get()
  async getAll(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<ActionTypeListDto>> {
    return await this.actionTypeService.getAll(tenantConnection, queryParam);
  }

  @Get('dropdown/list')
  async getDropdown(
    @TenantConnection() tenantConnection: DataSource,
  ): Promise<CommonResponseDto> {
    return await this.actionTypeService.getDropdown(tenantConnection);
  }

  @Get(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async getById(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.actionTypeService.getById(tenantConnection, id);
  }

  @Put(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async update(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
    @Body() updateActionType: CreateActionTypeDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.actionTypeService.update(
      tenantConnection,
      id,
      updateActionType,
      user,
    );
  }

  @Patch('toggle-status')
  async toggleStatus(
    @TenantConnection() tenantConnection: DataSource,
    @Body() ids: StatusDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return this.actionTypeService.toggleStatus(tenantConnection, ids, user);
  }

  @Delete(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async softDelete(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return this.actionTypeService.softDelete(tenantConnection, id);
  }
}
