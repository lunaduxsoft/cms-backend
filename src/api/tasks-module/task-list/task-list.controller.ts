import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Uuid } from 'src/common/types/common.type';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { User } from 'src/utils/decorators/user.decorator';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { StatusDto } from 'src/common/dto/toggle-status.dto';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { DataSource } from 'typeorm';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { TaskListService } from './task-list.service';
import { CreateTaskListDto } from './dto/create-task-list.dto';
import { TaskListConfigListDto } from './dto/task-list-config-list.dto';
import { UpdateTaskListDto } from './dto/update-task-list.dto';
import { Permissions } from 'src/api/rbac/decorators/permissions.decorator';
import { PermissionKey } from 'src/constants/enums/permission.enums';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { RbacGuard } from 'src/api/rbac/guards/rbac.guard';

@ApiTags('task-list/configuration')
@Controller({ path: 'task-list/configuration' })
@UseGuards(JwtAuthenticationGuard, TenantAuthGuard, RbacGuard)
export class TaskListController {
  constructor(private readonly taskListConfigurationService: TaskListService) {}

  @Permissions(PermissionKey.MODULES_TASKLIST_WRITE)
  @Post()
  @ApiResponse({
    type: CommonResponseDto,
  })
  async create(
    @TenantConnection() tenantConnection: DataSource,
    @Body() createTaskList: CreateTaskListDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.taskListConfigurationService.create(
      tenantConnection,
      createTaskList,
      user,
    );
  }

  @Permissions(PermissionKey.MODULES_TASKLIST_READ)
  @Get()
  async getAll(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<TaskListConfigListDto>> {
    return await this.taskListConfigurationService.getAllTaskLists(
      tenantConnection,
      queryParam,
    );
  }

  @Get('dropdown/list')
  async getDropdown(
    @TenantConnection() tenantConnection: DataSource,
  ): Promise<CommonResponseDto> {
    return await this.taskListConfigurationService.getDropdown(
      tenantConnection,
    );
  }

  @Permissions(PermissionKey.MODULES_TASKLIST_READ)
  @Get(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async getById(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.taskListConfigurationService.getById(
      tenantConnection,
      id,
    );
  }

  @Permissions(PermissionKey.MODULES_TASKLIST_WRITE)
  @Put(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async update(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
    @Body() updateTaskList: UpdateTaskListDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.taskListConfigurationService.update(
      tenantConnection,
      id,
      updateTaskList,
      user,
    );
  }

  @Permissions(PermissionKey.MODULES_TASKLIST_WRITE)
  @Patch('toggle-status')
  async toggleStatus(
    @TenantConnection() tenantConnection: DataSource,
    @Body() ids: StatusDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return this.taskListConfigurationService.toggleStatus(
      tenantConnection,
      ids,
      user,
    );
  }
}
