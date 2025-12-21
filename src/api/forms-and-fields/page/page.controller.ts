import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  UseGuards,
  Put,
  Delete,
  ParseUUIDPipe,
} from '@nestjs/common';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { DataSource } from 'typeorm';
import { User } from 'src/utils/decorators/user.decorator';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { Uuid } from 'src/common/types/common.type';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { PageService } from './page.service';
import { CreatePageDto } from './dto/create-page.dto';
import { UpdatePageDto } from './dto/update-page.dto';
import { ApiParam, ApiResponse } from '@nestjs/swagger';
import { Permissions } from '../../rbac/decorators/permissions.decorator';
import { PermissionKey } from 'src/constants/enums/permission.enums';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { PageDto } from './dto/page.dto';
import { RbacGuard } from 'src/api/rbac/guards/rbac.guard';

@Controller('pages')
@UseGuards(JwtAuthenticationGuard, TenantAuthGuard, RbacGuard)
export class PageController {
  constructor(private readonly pageService: PageService) {}

  @Permissions(PermissionKey.MASTERS_FORMS_AND_FIELDS_WRITE)
  @Post()
  async create(
    @TenantConnection() tenantConnection: DataSource,
    @Body() createPageData: CreatePageDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.pageService.createPage(
      tenantConnection,
      user,
      createPageData,
    );
  }

  @ApiResponse({ type: PageDto })
  @Permissions(PermissionKey.MASTERS_FORMS_AND_FIELDS_READ)
  @Get(':id')
  async getPageById(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.pageService.getById(tenantConnection, id);
  }

  @Permissions(PermissionKey.MASTERS_FORMS_AND_FIELDS_WRITE)
  @Put(':id')
  async updatePage(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
    @Body() updateData: UpdatePageDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.pageService.updatePage(
      tenantConnection,
      id,
      updateData,
      user,
    );
  }

  @Permissions(PermissionKey.MASTERS_FORMS_AND_FIELDS_DELETE)
  @Delete(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async softDelete(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.pageService.hardDelete(tenantConnection, id);
  }
}
