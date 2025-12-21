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
import { CaseFormTypeMappingEntity } from './case-form-type-mapping.entity';
import { FormEntity } from 'src/api/forms-and-fields/form/entities/form.entity';
import { FormSubmissionEntity } from 'src/api/form-submission-module/form-submission/entities/form-submission.entity';

@Entity('case_form_mapping')
export class CaseFormMappingEntity {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column({ type: 'uuid' })
  case_form_type_mapping_id: Uuid;

  @Order()
  @ManyToOne(() => CaseFormTypeMappingEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'case_form_type_mapping_id' })
  case_form_type_mapping: CaseFormTypeMappingEntity;

  @Order()
  @Column({ type: 'uuid' })
  form_id: Uuid;

  @Order()
  @ManyToOne(() => FormEntity)
  @JoinColumn({ name: 'form_id' })
  form: FormEntity;

  @Column()
  sequence_order: number;

  @Order()
  @OneToMany(() => FormSubmissionEntity, (caseMap) => caseMap.case_form_mapping)
  form_submission: FormSubmissionEntity[];
}
