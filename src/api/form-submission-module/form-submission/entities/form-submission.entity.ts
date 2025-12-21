import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { Uuid } from 'src/common/types/common.type';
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
import { FormFieldSubmissionEntity } from './form-field-submission.entity';
import { CaseEntity } from 'src/api/case-management/case/entities/case.entity';
import { FormEntity } from 'src/api/forms-and-fields/form/entities/form.entity';
import { ModuleType } from 'src/constants/enums/form-fields.enum';
import { CaseFormMappingEntity } from 'src/api/case-management/case/entities/case-form-mapping.entity';
import { RequestEntity } from 'src/api/request-management/request/entities/request.entity';
import { TasksEntity } from 'src/api/tasks-module/tasks/entities/tasks.entity';
import { InvestigationMappingEntity } from 'src/api/case-management-workspace/investigation-module/investigation/entities/investigation-mapping.entity';
import { NoticeMappingEntity } from 'src/api/case-management-workspace/notice-module/notice/entities/notice-mapping.entity';

@Entity('form_submission')
export class FormSubmissionEntity extends BaseModel {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column({ type: 'varchar' })
  module_type: ModuleType;

  @Order()
  @Column({ type: 'uuid', nullable: true })
  case_id: Uuid;

  @Order()
  @ManyToOne(() => CaseEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'case_id' })
  case?: CaseEntity;

  @Order()
  @Column({ type: 'uuid' })
  form_id: Uuid;

  @Order()
  @ManyToOne(() => FormEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'form_id' })
  form: FormEntity;

  @Order()
  @Column({ type: 'uuid', nullable: true })
  case_form_mapping_id: Uuid;

  @Order()
  @ManyToOne(() => CaseFormMappingEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'case_form_mapping_id' })
  case_form_mapping?: CaseFormMappingEntity;

  @Order()
  @Column({ type: 'uuid', nullable: true })
  investigation_mapping_id: Uuid;

  @Order()
  @ManyToOne(() => InvestigationMappingEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'investigation_mapping_id' })
  investigation_mapping?: InvestigationMappingEntity;

  @Order()
  @Column({ type: 'uuid', nullable: true })
  notice_mapping_id: Uuid;

  @Order()
  @ManyToOne(() => NoticeMappingEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'notice_mapping_id' })
  notice_mapping?: NoticeMappingEntity;

  @Order()
  @Column({ type: 'uuid', nullable: true })
  request_id: Uuid;

  @Order()
  @ManyToOne(() => RequestEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'request_id' })
  request?: RequestEntity;

  @Order()
  @Column({ type: 'uuid', nullable: true })
  task_submission_id: Uuid;

  @Order()
  @ManyToOne(() => TasksEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'task_submission_id' })
  task?: TasksEntity;

  @Order()
  @Column({ array: true, type: 'text', nullable: true })
  filenames?: string[];

  @Order()
  @Column({ type: 'uuid' })
  submitted_by: Uuid;

  @Order()
  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'submitted_by', referencedColumnName: 'id' })
  submitted: UserEntity;

  @Order()
  @Column({ type: 'uuid', nullable: true })
  updated_by: Uuid;

  @Order()
  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'updated_by', referencedColumnName: 'id' })
  updated: UserEntity;

  @Order()
  @OneToMany(() => FormFieldSubmissionEntity, (field) => field.form_submission)
  form_field_submission: FormFieldSubmissionEntity[];
}
