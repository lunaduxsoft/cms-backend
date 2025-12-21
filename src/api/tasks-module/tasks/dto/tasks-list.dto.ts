import { Expose, Type } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { Uuid } from 'src/common/types/common.type';
import { TaskStatus } from 'src/constants/enums/system.enums';

class TaskListDto {
  name: string;

  @Expose()
  @Type(() => MinimalObjectDto)
  group: MinimalObjectDto;
}
export class TasksListDto {
  @Expose()
  id: Uuid;

  @Expose()
  case_id: string;

  @Expose()
  status: TaskStatus;

  @Expose()
  @Type(() => TaskListDto)
  task_list: TaskListDto;

  @Expose()
  @Type(() => MinimalObjectDto)
  form_submission: MinimalObjectDto;

  @Expose()
  @Type(() => MinimalUserDto)
  assigned_user: MinimalUserDto;

  @Expose()
  @Type(() => MinimalUserDto)
  created: MinimalUserDto;

  @Expose()
  @Type(() => MinimalUserDto)
  updated: MinimalUserDto;

  @Expose()
  @Type(() => Date)
  created_at: Date;

  @Expose()
  @Type(() => Date)
  updated_at: Date;
}
