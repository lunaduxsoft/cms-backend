import {
  Injectable,
  NotFoundException,
  Logger,
  InternalServerErrorException,
  HttpException,
  ConflictException,
} from '@nestjs/common';
import { DataSource, In } from 'typeorm';
import { plainToInstance } from 'class-transformer';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CreateTaskListDto } from './dto/create-task-list.dto';
import { TaskListEntity } from './entities/task-list.entity';
import { TaskListDto } from './dto/task-list.dto';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { TaskListConfigListDto } from './dto/task-list-config-list.dto';
import { applyPaginationAndColumns } from 'src/utils/offset-pagination';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { Uuid } from 'aws-sdk/clients/groundstation';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { UpdateTaskListDto } from './dto/update-task-list.dto';
import { StatusDto } from 'src/common/dto/toggle-status.dto';

@Injectable()
export class TaskListService {
  private readonly logger = new Logger(TaskListService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async create(
    tenantConnection: DataSource,
    createData: CreateTaskListDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const taskListRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        TaskListEntity,
      );

      await taskListRepository.insert({
        ...createData,
        created: { id: user.id },
      });

      return {
        message: 'Task Configured successfully.',
      };
    } catch (error) {
      logError('Error setting configuring Task', this.logger, error);
      if (error.code === '23505' || error.detail.includes('name')) {
        throw new ConflictException('Task with same name already exists.');
      }
      throw new InternalServerErrorException('Failed to configure Task.');
    }
  }

  async getAllTaskLists(
    tenantConnection: DataSource,
    queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<TaskListConfigListDto>> {
    try {
      const taskListRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        TaskListEntity,
      );
      const query = await taskListRepository
        .createQueryBuilder('taskList')
        .leftJoinAndSelect('taskList.form_type', 'form_type')
        .leftJoinAndSelect('taskList.form', 'form')
        .leftJoinAndSelect('taskList.group', 'group')
        .leftJoinAndSelect('taskList.created', 'created')
        .leftJoinAndSelect('taskList.updated', 'updated')
        .select([
          'taskList',
          'form_type.name',
          'form.name',
          'group.name',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
        ])
        .orderBy('taskList.is_active', 'DESC')
        .addOrderBy('taskList.created_at', 'DESC');

      if (queryParam.q) {
        const searchFields = [
          'taskList.name',
          'form_type.name',
          'form.name',
          'group.name',
        ]; // Add all searchable string columns
        const searchQuery = searchFields
          .map((field) => `${field} ILIKE :q`)
          .join(' OR ');

        query.andWhere(`(${searchQuery})`, { q: `%${queryParam.q}%` });
      }

      const [list, metaDto] = await applyPaginationAndColumns<TaskListEntity>(
        query,
        queryParam,
        'taskList',
        {
          skipCount: false,
          takeAll: false,
        },
      );

      return new OffsetPaginatedDto(
        plainToInstance(TaskListConfigListDto, list, {
          excludeExtraneousValues: true,
        }),
        metaDto,
      );
    } catch (error) {
      logError('Error fetching records', this.logger, error);
      throw new InternalServerErrorException('Failed to retrieve records');
    }
  }

  async getDropdown(tenantConnection: DataSource): Promise<CommonResponseDto> {
    try {
      const taskListRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        TaskListEntity,
      );

      const query = await taskListRepository
        .createQueryBuilder('taskList')
        .select(['taskList.id', 'taskList.name'])
        .where('taskList.is_active = true')
        .orderBy('taskList.created_at', 'DESC')
        .getMany();

      return {
        data: plainToInstance(MinimalObjectDto, query, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      logError('Error fetching records', this.logger, error);
      throw new InternalServerErrorException('Failed to retrieve records');
    }
  }

  async getById(
    tenantConnection: DataSource,
    id: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const taskListRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        TaskListEntity,
      );
      const roleExists = await taskListRepository
        .createQueryBuilder('taskList')
        .leftJoinAndSelect('taskList.created', 'created')
        .leftJoinAndSelect('taskList.updated', 'updated')
        .select([
          'taskList.id',
          'taskList.name',
          'taskList.description',
          'taskList.form_type_id',
          'taskList.form_id',
          'taskList.group_id',
          'taskList.is_active',
        ])
        .where('taskList.id = :id', { id })
        .getOne();

      if (!roleExists) {
        throw new NotFoundException('Task does not exist');
      }
      return {
        data: plainToInstance(TaskListDto, roleExists, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      logError(`Error Fetching Task with ID ${id}`, this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to retreive Task');
    }
  }

  async update(
    tenantConnection: DataSource,
    id: Uuid,
    updateData: UpdateTaskListDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const taskListRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        TaskListEntity,
      );

      const result = await taskListRepository.update(id, {
        updated: { id: user.id },
        ...updateData,
      });

      if (result.affected === 0) {
        throw new NotFoundException('Task does not exist');
      }
      return {
        message: 'Task updated',
      };
    } catch (error) {
      this.logger.error(`Error Updating Task with ID ${id}`, error);
      if (error.code === '23505' || error.detail.includes('name')) {
        throw new ConflictException('Task with this name already exists');
      }
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to update Task');
    }
  }

  async toggleStatus(
    tenantConnection: DataSource,
    updateIDs: StatusDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const taskListRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        TaskListEntity,
      );

      const result = await taskListRepository.update(
        { id: In(updateIDs.ids) },
        {
          is_active: () => 'NOT is_active',
          updated: { id: user.id },
        },
      );

      if (result.affected === 0) {
        throw new NotFoundException('No records found for the provided IDs');
      }

      return { message: 'Status updated successfully' };
    } catch (error) {
      this.logger.error(`Error Updating with ID ${updateIDs}`, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to update status');
    }
  }
}
