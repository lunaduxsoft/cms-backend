import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { RequestService } from './services/request.service';
import { RequestListService } from './services/request-list.service';
import { RequestCreationService } from './services/request-creation.service';
import { FilesInterceptor } from '@nestjs/platform-express';
import { CaseFilterDto } from 'src/api/case-management/case/dto/case-filter.dto';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { User } from 'src/utils/decorators/user.decorator';
import { DataSource } from 'typeorm';
import { CreateRequestMultipartDto } from './dto/create-request-multipart.dto';
import { RequestQueryOptionsDto } from './dto/request-query-options.dto';
import { RequestListDto } from './dto/request-list.dto';
import { RequestDto } from './dto/request.dto';
import { Uuid } from 'src/common/types/common.type';
import { UpdateStatusDto } from './dto/update-status.dto';

@ApiTags('request')
@Controller('request')
@UseGuards(JwtAuthenticationGuard, TenantAuthGuard)
export class RequestController {
  constructor(
    private readonly requestService: RequestService,
    private readonly requestListService: RequestListService,
    private readonly requestCreationService: RequestCreationService,
  ) {}

  //   @Permissions(PermissionKey.CASE_MANAGEMENT_FRAUD_CREATE_QUICK_ADD)
  @Post()
  @UseInterceptors(FilesInterceptor('attachments'))
  async createRequest(
    @TenantConnection() tenantConnection: DataSource,
    @Body() createRequestBody: CreateRequestMultipartDto,
    @UploadedFiles() attachments: Express.Multer.File[],
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.requestCreationService.createRequest(
      tenantConnection,
      createRequestBody,
      attachments,
      user,
    );
  }

  @ApiResponse({ type: RequestListDto })
  @Get()
  async getAllRequests(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParam: RequestQueryOptionsDto,
    @User() user: MinimalUserDto,
  ): Promise<OffsetPaginatedDto<RequestListDto>> {
    return await this.requestListService.getAllRequests(
      tenantConnection,
      queryParam,
      user,
    );
  }

  @ApiResponse({ type: RequestDto })
  @Get(':requestId')
  @ApiParam({ name: 'requestId', type: 'String' })
  async getRequestById(
    @TenantConnection() tenantConnection: DataSource,
    @Param('requestId', ParseUUIDPipe) requestId: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.requestService.getRequestById(
      tenantConnection,
      requestId,
    );
  }

  @Get('filters/metadata')
  async getColumns(
    @TenantConnection() tenantConnection: DataSource,
  ): Promise<CommonResponseDto> {
    return await this.requestListService.getColumns(tenantConnection);
  }

  @Post('filters/search')
  async getFilteredRequests(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParam: RequestQueryOptionsDto,
    @Body() filterDto: CaseFilterDto,
    @User() user: MinimalUserDto,
  ): Promise<OffsetPaginatedDto<RequestListDto>> {
    return this.requestListService.getFilteredRequests(
      tenantConnection,
      queryParam,
      filterDto,
      user,
    );
  }

  @Get('/metadata/status-filters/counts')
  async getRequestCount(
    @TenantConnection() tenantConnection: DataSource,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.requestService.getRequestsCount(tenantConnection, user);
  }

  @Put('update/status')
  @UseInterceptors(FilesInterceptor('attachments'))
  async updateRequestStatus(
    @TenantConnection() tenantConnection: DataSource,
    @Body() updateRequestBody: UpdateStatusDto,
    @UploadedFiles() attachments: Express.Multer.File[],
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.requestService.updateRequestStatus(
      tenantConnection,
      updateRequestBody,
      attachments,
      user,
    );
  }

  //   @Get('/request-assignment/:requestId')
  //   async getRequestAssignments(
  //     @TenantConnection() tenantConnection: DataSource,
  //     @Param('requestId', ParseUUIDPipe) requestId: Uuid,
  //   ): Promise<CommonResponseDto> {
  //     return await this.requestService.getRequestAssignments(tenantConnection, requestId);
  //   }
}
