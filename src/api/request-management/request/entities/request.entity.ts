import { Uuid } from 'aws-sdk/clients/groundstation';
import { FormTypeEntity } from 'src/api/masters/form-type/entities/form-type.entity';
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
import { RequestAssignmentEntity } from './request-assignment.entity';
import { RequestStatus } from 'src/constants/enums/request-management/request.enum';
import { FormSubmissionEntity } from 'src/api/form-submission-module/form-submission/entities/form-submission.entity';
import { UserEntity } from 'src/api/teams/users/entities/user.entity';

@Entity('request')
export class RequestEntity extends BaseModel {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column({ unique: true, nullable: true })
  request_id: string;

  @Order()
  @Column({ nullable: true })
  reference_id?: string;

  @Order()
  @Column({ type: 'uuid' })
  form_type_id: Uuid;

  @Order()
  @ManyToOne(() => FormTypeEntity)
  @JoinColumn({ name: 'form_type_id', referencedColumnName: 'id' })
  form_type: FormTypeEntity;

  @Order()
  @Column({ type: 'text', default: RequestStatus.UNSUBMITTED })
  status: RequestStatus;

  @Order()
  @Column({ type: 'uuid' })
  created_by: Uuid;

  @Order()
  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'created_by', referencedColumnName: 'id' })
  created: UserEntity;

  @Order()
  @Column({ type: 'uuid', nullable: true })
  updated_by: Uuid;

  @Order()
  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'updated_by', referencedColumnName: 'id' })
  updated: UserEntity;

  @OneToMany(() => RequestAssignmentEntity, (stepStatus) => stepStatus.request)
  request_assignment: RequestAssignmentEntity[];

  @OneToMany(
    () => FormSubmissionEntity,
    (formSubmission) => formSubmission.request,
  )
  form_submission: FormSubmissionEntity[];
}
