import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Uuid } from 'src/common/types/common.type';
import { ApiParam, ApiTags } from '@nestjs/swagger';
import { User } from 'src/utils/decorators/user.decorator';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { DataSource } from 'typeorm';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { CaseRemarkService } from './case-remark.service';
import { CreateCaseRemarkDto } from './dto/create-case-remark.dto';

@ApiTags('case-remark')
@Controller({ path: 'case-remark' })
@UseGuards(JwtAuthenticationGuard)
@UseGuards(TenantAuthGuard)
export class CaseRemarkController {
  constructor(private readonly caseRemarkService: CaseRemarkService) {}

  @Post()
  async create(
    @TenantConnection() tenantConnection: DataSource,
    @Body() createCaseRemark: CreateCaseRemarkDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.caseRemarkService.create(
      tenantConnection,
      createCaseRemark,
      user,
    );
  }

  @Get('/:id')
  @ApiParam({ name: 'id', type: 'String' })
  async getAll(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) caseId: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.caseRemarkService.getAll(tenantConnection, caseId);
  }
}
