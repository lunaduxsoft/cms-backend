import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
import { FormSubmissionEntity } from './form-submission.entity';
import { Uuid } from 'src/common/types/common.type';
import { FormFieldEntity } from 'src/api/forms-and-fields/form-field/entites/form-field.entity';
@Entity({ name: 'form_field_rollover_map' })
export class FormFieldRolloverMapEntity {
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Column('uuid')
  source_form_submission_id: Uuid;

  @ManyToOne(() => FormSubmissionEntity, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'source_form_submission_id' })
  source_form_submission: FormSubmissionEntity;

  @Column('uuid')
  target_form_submission_id: Uuid;

  @ManyToOne(() => FormSubmissionEntity, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'target_form_submission_id' })
  target_form_submission: FormSubmissionEntity;
}
