import {
  Controller,
  UseGuards,
  UseInterceptors,
  Post,
  UploadedFiles,
  Body,
  Get,
  Query,
  Param,
  ParseUUIDPipe,
  Put,
  BadRequestException,
  Delete,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiBody, ApiConsumes, ApiParam, ApiTags } from '@nestjs/swagger';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { User } from 'src/utils/decorators/user.decorator';
import { DataSource } from 'typeorm';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import {
  CaseNoticeWithDocumentsDto,
  CreateCaseNoticeDto,
} from './dto/create-case-notice.dto';
import { CaseNoticeService } from './case-notice.service';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { CaseNoticeListDto } from './dto/case-notice-list.dto';
import { Uuid } from 'src/common/types/common.type';
import { UpdateCaseNoticeDto } from './dto/update-case-notice.dto';
import { JwtAuthenticationGuard } from '../auth/guards/jwt-authentication.guard';

@ApiTags('case-notice')
@Controller({ path: 'case-notice' })
@UseGuards(JwtAuthenticationGuard)
@UseGuards(TenantAuthGuard)
export class CaseNoticeController {
  constructor(private readonly caseNoticeService: CaseNoticeService) {}

  @ApiConsumes('multipart/form-data')
  @ApiBody({
    description: 'Create Case Notice with documents',
    type: CaseNoticeWithDocumentsDto,
  })
  @UseInterceptors(FilesInterceptor('documents'))
  @Post()
  async create(
    @TenantConnection() tenantConnection: DataSource,
    // @TenantSchema() tenantSchema: string,
    @Body() createData: CreateCaseNoticeDto,
    @UploadedFiles() documents: Express.Multer.File[],
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.caseNoticeService.create(
      tenantConnection,
      // tenantSchema,
      createData,
      documents,
      user,
    );
  }

  @Delete('document/delete')
  async deleteDocument(
    @TenantConnection() tenantConnection: DataSource,
    @Query('caseNoticeDocumentId') caseNoticeDocumentId: Uuid,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    if (!caseNoticeDocumentId) {
      throw new BadRequestException('File key is required');
    }

    return await this.caseNoticeService.deleteCaseNoticeDocument(
      tenantConnection,
      caseNoticeDocumentId,
      user,
    );
  }

  @Get('case/:id')
  async getAll(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) caseId: Uuid,
    @Query() queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<CaseNoticeListDto>> {
    return await this.caseNoticeService.getAll(
      tenantConnection,
      caseId,
      queryParam,
    );
  }

  @Get(':id')
  @ApiParam({ name: 'id' })
  async getById(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.caseNoticeService.getById(tenantConnection, id);
  }

  @ApiConsumes('multipart/form-data')
  @ApiBody({
    description: 'Update Case Notice with documents',
    type: CaseNoticeWithDocumentsDto,
  })
  @UseInterceptors(FilesInterceptor('documents'))
  @Put(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async update(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
    @Body() updateCaseNotice: UpdateCaseNoticeDto,
    @UploadedFiles() documents: Express.Multer.File[],
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.caseNoticeService.update(
      tenantConnection,
      id,
      updateCaseNotice,
      documents,
      user,
    );
  }
}
