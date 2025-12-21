import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  UseGuards,
  ParseUUIDPipe,
  Query,
  Put,
  UseInterceptors,
  UploadedFiles,
} from '@nestjs/common';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { DataSource } from 'typeorm';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { Uuid } from 'src/common/types/common.type';
import { ApiParam, ApiTags } from '@nestjs/swagger';
import { CaseService } from './services/case.service';
import { User } from 'src/utils/decorators/user.decorator';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { CaseListDto } from './dto/case-list-dto';
import { CaseQueryOptionsDto } from './dto/case-query-options.dto';
import { UpdateCaseDto } from './dto/update-case.dto';
import { CaseFilterDto } from './dto/case-filter.dto';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CaseCreationService } from './services/case-creation.service';
import { CaseFilterService } from './services/case-filter.service';
import { Permissions } from 'src/api/rbac/decorators/permissions.decorator';
import { PermissionKey } from 'src/constants/enums/permission.enums';
import { CaseUpdateService } from './services/case-update.service';
import { CaseListService } from './services/case-list.service';
import { FilesInterceptor } from '@nestjs/platform-express';
import { CreateCaseMultipartDto } from './dto/create-case-multipart.dto';
import { RbacGuard } from 'src/api/rbac/guards/rbac.guard';

@ApiTags('case')
@Controller('case')
@UseGuards(JwtAuthenticationGuard, TenantAuthGuard, RbacGuard)
export class CaseController {
  constructor(
    private readonly caseService: CaseService,
    private readonly caseListService: CaseListService,
    private readonly caseCreationService: CaseCreationService,
    private readonly caseFilterService: CaseFilterService,
    private readonly caseUpdateService: CaseUpdateService,
  ) {}

  @Permissions(PermissionKey.CASE_MANAGEMENT_FRAUD_CREATE_QUICK_ADD)
  @Post()
  @UseInterceptors(FilesInterceptor('attachments'))
  async createCase(
    @TenantConnection() tenantConnection: DataSource,
    @Body() createCaseBody: CreateCaseMultipartDto,
    @UploadedFiles() attachments: Express.Multer.File[],
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.caseCreationService.createCase(
      tenantConnection,
      createCaseBody,
      attachments,
      user,
    );
  }

  @Get()
  async getAllCases(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParam: CaseQueryOptionsDto,
    @User() user: MinimalUserDto,
  ): Promise<OffsetPaginatedDto<CaseListDto>> {
    return await this.caseListService.getAllCases(
      tenantConnection,
      queryParam,
      user,
    );
  }

  @Get('/options')
  async getCaseOptionsList(
    @TenantConnection() tenantConnection: DataSource,
  ): Promise<CommonResponseDto> {
    return await this.caseService.getCaseOptionsList(tenantConnection);
  }

  @Get(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async getByCaseId(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.caseService.getCaseById(tenantConnection, id, user);
  }

  // @Permissions(PermissionKey.CASE_MANAGEMENT_FRAUD_UPDATE_STATUS)
  @Put(':caseId')
  @ApiParam({ name: 'id', type: 'String' })
  async update(
    @TenantConnection() tenantConnection: DataSource,
    @Param('caseId', ParseUUIDPipe) caseId: Uuid,
    @Body() updateCase: UpdateCaseDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.caseUpdateService.updateCase(
      tenantConnection,
      caseId,
      updateCase,
      user,
    );
  }

  @Get('filters/metadata')
  async getColumns(
    @TenantConnection() tenantConnection: DataSource,
  ): Promise<CommonResponseDto> {
    return await this.caseFilterService.getColumns(tenantConnection);
  }

  @Post('filters/search')
  async getFilteredCases(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParam: CaseQueryOptionsDto,
    @Body() filterDto: CaseFilterDto,
    @User() user: MinimalUserDto,
  ): Promise<OffsetPaginatedDto<CaseListDto>> {
    return this.caseFilterService.getFilteredCases(
      tenantConnection,
      queryParam,
      filterDto,
      user,
    );
  }

  @Get('/metadata/status-filters/counts')
  async getCasesCount(
    @TenantConnection() tenantConnection: DataSource,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.caseService.getCasesCount(tenantConnection, user);
  }

  @Get('/case-assignment/:caseId')
  async getCasesAssignments(
    @TenantConnection() tenantConnection: DataSource,
    @Param('caseId', ParseUUIDPipe) caseId: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.caseService.getCaseAssignments(tenantConnection, caseId);
  }
}
