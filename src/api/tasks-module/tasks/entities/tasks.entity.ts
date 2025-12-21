import { CaseEntity } from 'src/api/case-management/case/entities/case.entity';
import { FormSubmissionEntity } from 'src/api/form-submission-module/form-submission/entities/form-submission.entity';
import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { Uuid } from 'src/common/types/common.type';
import { TaskStatus } from 'src/constants/enums/system.enums';
import { Order } from 'src/infra/database/decorators/order.decorator';
import { BaseModel } from 'src/infra/database/models/base.model';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { TaskListEntity } from '../../task-list/entities/task-list.entity';

@Entity('tasks')
export class TasksEntity extends BaseModel {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column()
  task_list_id: Uuid;

  @Order()
  @ManyToOne(() => TaskListEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'task_list_id' })
  task_list: TaskListEntity;

  @Order()
  @Column({ type: 'uuid' })
  case_id: Uuid;

  @Order()
  @ManyToOne(() => CaseEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'case_id', referencedColumnName: 'id' })
  case: CaseEntity;

  @Order()
  @Column({ type: 'uuid' })
  assigned_user_id: Uuid;

  @Order()
  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'assigned_user_id', referencedColumnName: 'id' })
  assigned_user: UserEntity;

  @Order()
  @Column({ type: 'text', default: TaskStatus.NEW })
  status: TaskStatus;

  @Order()
  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'created_by', referencedColumnName: 'id' })
  created: UserEntity;

  @Order()
  @ManyToOne(() => UserEntity, { nullable: true })
  @JoinColumn({
    name: 'updated_by',
    referencedColumnName: 'id',
  })
  updated: UserEntity;

  @Order()
  @OneToMany(() => FormSubmissionEntity, (field) => field.task)
  form_submission: FormSubmissionEntity[];
}
