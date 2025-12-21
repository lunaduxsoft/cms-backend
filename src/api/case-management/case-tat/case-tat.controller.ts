import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Uuid } from 'src/common/types/common.type';
import { ApiParam, ApiTags } from '@nestjs/swagger';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { DataSource } from 'typeorm';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { CaseTatService } from './case-tat.service';
import { EvaluateTatDueDateDto } from './dto/evaluate-tat-due-date.dto';

@ApiTags('case-tat')
@Controller({ path: 'case-tat' })
@UseGuards(JwtAuthenticationGuard, TenantAuthGuard)
export class CaseTatController {
  constructor(private readonly caseTatService: CaseTatService) {}

  @Get(':caseUserLevelId')
  @ApiParam({ name: 'caseUserLevelId', type: 'String' })
  async getCaseUserTatDetails(
    @TenantConnection() tenantConnection: DataSource,
    @Param('caseUserLevelId', ParseUUIDPipe) caseUserLevelId: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.caseTatService.getCaseUserTatDetails(
      tenantConnection,
      caseUserLevelId,
    );
  }

  @Post('evaluate-substatus-tat')
  async evaluateDueDate(
    @TenantConnection() tenantConnection: DataSource,
    @Body() evaluateTat: EvaluateTatDueDateDto,
  ): Promise<CommonResponseDto> {
    return await this.caseTatService.calculateSubStatusTat(
      tenantConnection,
      evaluateTat,
    );
  }

  @Get(':caseId/:caseSubStatusId')
  async getCaseSubStatusTatDetails(
    @TenantConnection() tenantConnection: DataSource,
    @Param('caseId', ParseUUIDPipe) caseId: Uuid,
    @Param('caseSubStatusId', ParseUUIDPipe) caseSubStatusId: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.caseTatService.getCaseSubStatusTatDetails(
      tenantConnection,
      caseId,
      caseSubStatusId,
    );
  }
}
