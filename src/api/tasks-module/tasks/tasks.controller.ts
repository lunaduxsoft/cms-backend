import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { TasksService } from './services/tasks.service';
import { FilesInterceptor } from '@nestjs/platform-express';
import { TasksSubmissionService } from './services/task-submission.service';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { User } from 'src/utils/decorators/user.decorator';
import { DataSource } from 'typeorm';
import { SubmitTaskMultipartDto } from './dto/submit-task-mulitpart.dto';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { TasksListDto } from './dto/tasks-list.dto';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { ApiParam, ApiResponse } from '@nestjs/swagger';
import { Uuid } from 'src/common/types/common.type';
import { TaskDto } from './dto/task.dto';
import { AssignTaskDto } from './dto/assign-task.dto';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';

@UseGuards(JwtAuthenticationGuard, TenantAuthGuard)
@Controller('tasks')
export class TasksController {
  constructor(
    private readonly tasksService: TasksService,
    private readonly tasksSubmissionService: TasksSubmissionService,
  ) {}

  //   @Permissions(PermissionKey.MODULES_NOTICE_WRITE)
  @Post('/assign')
  async assignTask(
    @TenantConnection() tenantConnection: DataSource,
    @Body() assignTask: AssignTaskDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.tasksService.assignTask(
      tenantConnection,
      assignTask,
      user,
    );
  }

  //   @Permissions(PermissionKey.MODULES_NOTICE_WRITE)
  @UseInterceptors(FilesInterceptor('attachments'))
  @Post()
  async createTaskSubmission(
    @TenantConnection() tenantConnection: DataSource,
    @Body() submitTaskBody: SubmitTaskMultipartDto,
    @UploadedFiles() attachments: Express.Multer.File[] = [],
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.tasksSubmissionService.submitTask(
      tenantConnection,
      submitTaskBody,
      attachments ?? [],
      user,
    );
  }

  //   @Permissions(PermissionKey.TEAMS_ROLES_READ)
  @ApiResponse({ type: TasksListDto })
  @Get()
  async getAll(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParam: QueryParamOptionsDto,
    @User() user: MinimalUserDto,
  ): Promise<OffsetPaginatedDto<TasksListDto>> {
    return await this.tasksService.getAllTasks(
      tenantConnection,
      queryParam,
      user,
    );
  }

  //   @Permissions(PermissionKey.MODULES_NOTICE_READ)
  @ApiResponse({ type: TaskDto })
  @Get(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async getById(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) taskId: Uuid,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.tasksService.getTaskDetails(
      tenantConnection,
      taskId,
      user,
    );
  }
}
