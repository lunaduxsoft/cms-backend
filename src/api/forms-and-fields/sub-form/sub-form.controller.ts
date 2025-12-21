import {
  Controller,
  Post,
  Body,
  UseGuards,
  Get,
  ParseUUIDPipe,
  Param,
} from '@nestjs/common';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { DataSource } from 'typeorm';
import { User } from 'src/utils/decorators/user.decorator';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { Permissions } from '../../rbac/decorators/permissions.decorator';
import { PermissionKey } from 'src/constants/enums/permission.enums';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { SubFormService } from './sub-form.service';
import { CreateSubFormDto } from './dto/create-sub-from.dto';
import { ApiResponse } from '@nestjs/swagger';
import { SubFormDto } from './dto/sub-form.dto';
import { Uuid } from 'src/common/types/common.type';
import { RbacGuard } from 'src/api/rbac/guards/rbac.guard';

@Controller('sub-forms')
@UseGuards(JwtAuthenticationGuard, TenantAuthGuard, RbacGuard)
export class SubFormController {
  constructor(private readonly subFormService: SubFormService) {}

  @Permissions(PermissionKey.MASTERS_FORMS_AND_FIELDS_WRITE)
  @Post()
  async createSubForm(
    @TenantConnection() tenantConnection: DataSource,
    @Body() createFormData: CreateSubFormDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.subFormService.createSubForm(
      tenantConnection,
      createFormData,
      user,
    );
  }

  @ApiResponse({ type: SubFormDto })
  @Permissions(PermissionKey.MASTERS_FORMS_AND_FIELDS_WRITE)
  @Get(':id')
  async getFormById(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.subFormService.getSubFormById(tenantConnection, id);
  }
}
