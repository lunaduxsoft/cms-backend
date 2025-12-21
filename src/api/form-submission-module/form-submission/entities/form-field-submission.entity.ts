import { Uuid } from 'src/common/types/common.type';
import { Order } from 'src/infra/database/decorators/order.decorator';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { FormFieldEntity } from 'src/api/forms-and-fields/form-field/entites/form-field.entity';
import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { FormSubmissionEntity } from './form-submission.entity';
import { FormFieldSubmissionAttachmentEntity } from './form-field-submission-attachments.entity';

@Entity('form_field_submission')
export class FormFieldSubmissionEntity {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Column({ type: 'uuid' })
  form_submission_id: Uuid;

  @ManyToOne(() => FormSubmissionEntity, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'form_submission_id' })
  form_submission: FormSubmissionEntity;

  @Order()
  @Column({ type: 'uuid', nullable: true })
  form_field_id: Uuid;

  @Order()
  @ManyToOne(() => FormFieldEntity, {
    eager: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'form_field_id', referencedColumnName: 'id' })
  form_field: FormFieldEntity;

  @Order()
  @Column({ type: 'jsonb', nullable: true })
  rawValue: any;

  @Order()
  @Column('text', { array: true, nullable: true })
  filenames?: string[];

  @Order()
  @Column({ type: 'text', nullable: true })
  text_value?: string;

  @Order()
  @Column({ type: 'numeric', nullable: true })
  number_value?: number;

  @Order()
  @Column('uuid', { array: true, nullable: true })
  selected_id?: string[];

  @Order()
  @Column({ type: 'boolean', nullable: true })
  boolean_value?: boolean;

  @Order()
  @Column({ type: 'timestamptz', nullable: true })
  date_value?: Date;

  @Order()
  @Column()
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
  @OneToMany(
    () => FormFieldSubmissionAttachmentEntity,
    (field) => field.form_field_submission,
  )
  form_field_submission_attachments: FormFieldSubmissionAttachmentEntity[];
}
