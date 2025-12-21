import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { DataSource } from 'typeorm';
import { AssignTaskDto } from '../dto/assign-task.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { TasksEntity } from '../entities/tasks.entity';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { TasksListDto } from '../dto/tasks-list.dto';
import { plainToInstance } from 'class-transformer';
import { applyPaginationAndColumns } from 'src/utils/offset-pagination';
import { PermissionKey } from 'src/constants/enums/permission.enums';
import { Uuid } from 'src/common/types/common.type';
import { TaskDto } from '../dto/task.dto';
import { CaseUtilsService } from 'src/api/case-management/case/services/case-utils.service';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { FormFetcherService } from 'src/api/form-submission-module/form-submission/services/fetcher service/form-fetcher.service';

@Injectable()
export class TasksService {
  private readonly logger = new Logger(TasksService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    private readonly caseUtilsService: CaseUtilsService,
    private readonly formFetcherService: FormFetcherService,
  ) {}

  async assignTask(
    tenantConnection: DataSource,
    assignTaskData: AssignTaskDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const tasksRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        TasksEntity,
      );

      await tasksRepository.insert({
        ...assignTaskData,
        created: { id: user.id },
      });

      return {
        message: 'Task Assigned.',
      };
    } catch (error) {
      logError('Error assigning Task', this.logger, error);
      throw new InternalServerErrorException('Failed to assign Task.');
    }
  }

  async getAllTasks(
    tenantConnection: DataSource,
    queryParam: QueryParamOptionsDto,
    user: MinimalUserDto,
  ): Promise<OffsetPaginatedDto<TasksListDto>> {
    try {
      const tasksRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        TasksEntity,
      );

      const allowedGroupIds = await this.caseUtilsService.getAllowedGroupIds(
        tenantConnection,
        user.id,
        PermissionKey.CASE_MANAGEMENT_FRAUD_MANAGE_OWN_GROUP_TASKS,
        PermissionKey.CASE_MANAGEMENT_FRAUD_MANAGE_OTHER_GROUP_TASKS,
      );

      const query = await tasksRepository
        .createQueryBuilder('task')
        .leftJoinAndSelect('task.task_list', 'task_list')
        .leftJoinAndSelect('task_list.group', 'group')
        .leftJoinAndSelect('task.form_submission', 'form_submission')
        .leftJoinAndSelect('task.assigned_user', 'assigned_user')
        .leftJoinAndSelect('task.created', 'created')
        .leftJoinAndSelect('task.updated', 'updated')
        .select([
          'task.id',
          'task.case_id',
          'task.status',
          'task_list.name',
          'task.created_at',
          'group.id',
          'group.name',
          'form_submission.id',
          'assigned_user.first_name',
          'assigned_user.middle_name',
          'assigned_user.last_name',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
        ])
        .orderBy('task.created_at', 'DESC');

      if (allowedGroupIds.length) {
        query.andWhere('group.id IN (:...allowedGroupIds)', {
          allowedGroupIds,
        });
      } else {
        query.andWhere('task.assigned_user_id =:userId', { userId: user.id });
      }

      if (queryParam.q) {
        const searchFields = [
          'task_list.name',
          'group.name',
          'assigned_user.first_name',
          'assigned_user.middle_name',
          'assigned_user.last_name',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
        ]; // Add all searchable string columns
        const searchQuery = searchFields
          .map((field) => `${field} ILIKE :q`)
          .join(' OR ');

        query.andWhere(`(${searchQuery})`, { q: `%${queryParam.q}%` });
      }

      const [list, metaDto] = await applyPaginationAndColumns<TasksEntity>(
        query,
        queryParam,
        'task',
        {
          skipCount: false,
          takeAll: false,
        },
      );

      return new OffsetPaginatedDto(
        plainToInstance(TasksListDto, list, {
          excludeExtraneousValues: true,
        }),
        metaDto,
      );
    } catch (error) {
      logError('Error fetching records', this.logger, error);
      throw new InternalServerErrorException('Failed to retrieve records');
    }
  }

  async getTaskDetails(
    tenantConnection: DataSource,
    taskId: Uuid,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const tasksRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        TasksEntity,
      );

      const taskData = await tasksRepository
        .createQueryBuilder('task')
        .leftJoinAndSelect('task.task_list', 'task_list')
        .select(['task.id', 'task.case_id', 'task_list.form_id'])
        .where('task.id =:taskId', { taskId })
        .getOne();

      const formId = taskData.task_list.form_id;
      const form = await this.formFetcherService.getFormById(
        tenantConnection,
        taskData.task_list.form_id,
        user.id,
      );

      const taskDetails = {
        id: taskData.id,
        case_id: taskData.case_id,
        form_id: formId,
        form,
      };

      return {
        data: plainToInstance(TaskDto, taskDetails, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      logError(`Error fetching Task Details`, this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to Task Details');
    }
  }
}
