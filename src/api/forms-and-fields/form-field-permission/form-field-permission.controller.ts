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
import { ApiResponse, ApiTags } from '@nestjs/swagger';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { DataSource } from 'typeorm';
import { FormFieldPermissionService } from './form-field-permission.service';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { ManageFormFieldPermissionDto } from './dto/manage-form-field-permission.dto';
import { FormFieldPermissionListDto } from './dto/common-form-field-permission-list';

@ApiTags('form-field-permissions')
@Controller({ path: 'form-field-permissions' })
@UseGuards(JwtAuthenticationGuard)
@UseGuards(TenantAuthGuard)
export class FormFieldPermissionController {
  constructor(
    private readonly formFieldPermissionService: FormFieldPermissionService,
  ) {}

  @Post()
  async manageGroupPermissions(
    @TenantConnection() tenantConnection: DataSource,
    @Body() managePermissions: ManageFormFieldPermissionDto,
  ): Promise<CommonResponseDto> {
    return await this.formFieldPermissionService.managePermissions(
      tenantConnection,
      managePermissions,
    );
  }

  @ApiResponse({ type: FormFieldPermissionListDto })
  @Get(':id')
  async getPermissionsByFormField(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) formFieldID: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.formFieldPermissionService.getPermissionsByFormField(
      tenantConnection,
      formFieldID,
    );
  }
}
