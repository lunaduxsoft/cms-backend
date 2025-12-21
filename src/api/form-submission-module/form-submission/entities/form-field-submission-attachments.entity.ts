import { Uuid } from 'src/common/types/common.type';
import { Order } from 'src/infra/database/decorators/order.decorator';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { FormFieldSubmissionEntity } from './form-field-submission.entity';
import { UserEntity } from 'src/api/teams/users/entities/user.entity';

@Entity({ name: 'form_field_submission_attachments' })
export class FormFieldSubmissionAttachmentEntity {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column({ type: 'uuid' })
  form_field_submission_id: string;

  @ManyToOne(
    () => FormFieldSubmissionEntity,
    (fieldSubmission) => fieldSubmission.form_field_submission_attachments,
    { onDelete: 'CASCADE' },
  )
  @JoinColumn({ name: 'form_field_submission_id' })
  form_field_submission: FormFieldSubmissionEntity;

  @Order()
  @Column()
  filename: string;

  @Order()
  @Column({ nullable: true })
  key: string; // storage key on S3 or MinIO

  @Order()
  @Column()
  mimetype: string;

  @Order()
  @Column('bigint')
  size: number;

  @Order()
  @Column({ default: false })
  uploaded_via_presigned_url: boolean;

  @Order()
  @ManyToOne(() => UserEntity, { nullable: true })
  @JoinColumn({
    name: 'uploaded_by',
    referencedColumnName: 'id',
  })
  uploaded: UserEntity;
}
