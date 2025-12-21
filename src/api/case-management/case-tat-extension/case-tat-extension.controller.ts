import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { DataSource } from 'typeorm';
import { User } from 'src/utils/decorators/user.decorator';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { CaseTatExtensionRequestService } from './services/case-tat-extension-request.service';
import { CreateTatExtensionRequestDto } from './dto/create-tat-extension-request.dto';
import { ApproveTatExtensionRequestDto } from './dto/approve-tat-extension-request.dto';
import { Uuid } from 'src/common/types/common.type';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { TatExtensionApprovalsList } from './dto/tat-extension-approvals-list.dto';
import { TatExtensionRequestList } from './dto/tat-extension-requests-list.dto';
import { CaseTatExtensionApprovalService } from './services/case-tat-extension-approval.service';
import { TatExtensionQueryParamsDto } from './dto/tat-extension-query-params.dto';

@ApiTags()
@Controller('case-tat-extension')
@UseGuards(JwtAuthenticationGuard, TenantAuthGuard)
export class CaseTatExtensionController {
  constructor(
    private readonly caseTatExtensionRequestService: CaseTatExtensionRequestService,
    private readonly caseTatExtensionApprovalService: CaseTatExtensionApprovalService,
  ) {}

  @Post()
  async createTatExtension(
    @TenantConnection() tenantConnection: DataSource,
    @Body() createData: CreateTatExtensionRequestDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.caseTatExtensionRequestService.createTatExtensionRequest(
      tenantConnection,
      createData,
      user,
    );
  }

  @Patch(':tatExtensionId')
  async approveTatExtension(
    @TenantConnection() tenantConnection: DataSource,
    @Param('tatExtensionId', ParseUUIDPipe) tatExtensionId: Uuid,
    @Body() approveData: ApproveTatExtensionRequestDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.caseTatExtensionApprovalService.approveTatExtensionRequest(
      tenantConnection,
      tatExtensionId,
      approveData,
      user,
    );
  }

  @Get('requests')
  async getTatExtensionRequests(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParam: TatExtensionQueryParamsDto,
    @User() user: MinimalUserDto,
  ): Promise<OffsetPaginatedDto<TatExtensionRequestList>> {
    return await this.caseTatExtensionRequestService.getTatExtensionRequests(
      tenantConnection,
      queryParam,
      user,
    );
  }

  @Get('approvals')
  async getCaseTatExtensionApprovals(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParam: TatExtensionQueryParamsDto,
    @User() user: MinimalUserDto,
  ): Promise<OffsetPaginatedDto<TatExtensionApprovalsList>> {
    return await this.caseTatExtensionApprovalService.getCaseTatExtensionApprovals(
      tenantConnection,
      queryParam,
      user,
    );
  }
}
