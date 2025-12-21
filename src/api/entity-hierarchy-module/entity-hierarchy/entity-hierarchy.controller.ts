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
  UseGuards,
} from '@nestjs/common';
import { ApiParam, ApiTags } from '@nestjs/swagger';
import { User } from 'src/utils/decorators/user.decorator';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { DataSource } from 'typeorm';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { EntityHierarchyService } from './entity-hierarchy.service';
import { CreateEntityDto } from './dto/create-entity.dto';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { EntityListDto } from './dto/entity-list.dto';
import { Uuid } from 'src/common/types/common.type';
import { UpdateEntityDto } from './dto/update-entity.dto';
import { StatusDto } from 'src/common/dto/toggle-status.dto';
import { MapEntityDto } from './dto/map-entity.dto';
import { PermissionKey } from 'src/constants/enums/permission.enums';
import { Permissions } from 'src/api/rbac/decorators/permissions.decorator';
import { RbacGuard } from 'src/api/rbac/guards/rbac.guard';

@ApiTags('entity')
@Controller({ path: 'entity' })
@UseGuards(JwtAuthenticationGuard, TenantAuthGuard, RbacGuard)
export class EntityHierarchyController {
  constructor(
    private readonly entityHierarchyService: EntityHierarchyService,
  ) {}

  @Permissions(PermissionKey.AUTOMATION_ENTITY_HIERARCHY_WRITE)
  @Put('map')
  @ApiParam({ name: 'id', type: 'String' })
  async mapEntity(
    @TenantConnection() tenantConnection: DataSource,
    @Body() mapEntity: MapEntityDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.entityHierarchyService.mapEntity(
      tenantConnection,
      mapEntity,
      user,
    );
  }

  @Get('get-mapped/:id')
  @ApiParam({ name: 'id', type: 'String' })
  async getMappedEntities(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.entityHierarchyService.getMappedEntities(
      tenantConnection,
      id,
    );
  }

  @Permissions(PermissionKey.AUTOMATION_ENTITY_HIERARCHY_WRITE)
  @Post('create')
  async create(
    @TenantConnection() tenantConnection: DataSource,
    @Body() createEntity: CreateEntityDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.entityHierarchyService.create(
      tenantConnection,
      createEntity,
      user,
    );
  }

  // @Permissions(PermissionKey.AUTOMATION_ENTITY_HIERARCHY_READ)
  @Get('/get/:id')
  async getAllEntities(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id') level_id: number,
    @Query() queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<EntityListDto>> {
    return await this.entityHierarchyService.getAllEntities(
      tenantConnection,
      level_id,
      queryParam,
    );
  }

  @Get('dropdown/:id')
  async getDropdown(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id') level_id: number,
  ): Promise<CommonResponseDto> {
    return await this.entityHierarchyService.getDropdown(
      tenantConnection,
      level_id,
    );
  }

  @Permissions(PermissionKey.AUTOMATION_ENTITY_HIERARCHY_READ)
  @Get(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async getById(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.entityHierarchyService.getById(tenantConnection, id);
  }

  @Permissions(PermissionKey.AUTOMATION_ENTITY_HIERARCHY_WRITE)
  @Put(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async update(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
    @Body() updateEntity: UpdateEntityDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.entityHierarchyService.update(
      tenantConnection,
      id,
      updateEntity,
      user,
    );
  }

  @Permissions(PermissionKey.AUTOMATION_ENTITY_HIERARCHY_WRITE)
  @Patch('toggle-status')
  async toggleStatus(
    @TenantConnection() tenantConnection: DataSource,
    @Body() ids: StatusDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return this.entityHierarchyService.toggleStatus(
      tenantConnection,
      ids,
      user,
    );
  }

  @Permissions(PermissionKey.AUTOMATION_ENTITY_HIERARCHY_DELETE)
  @Delete(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async softDelete(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return this.entityHierarchyService.softDelete(tenantConnection, id);
  }
}
