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
import { CaseEntity } from './case.entity';
import { FormTypeEntity } from 'src/api/masters/form-type/entities/form-type.entity';
import { CaseFormMappingEntity } from './case-form-mapping.entity';

@Entity('case_form_type_mapping')
export class CaseFormTypeMappingEntity {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column({ type: 'uuid' })
  case_id: Uuid;

  @Order()
  @ManyToOne(() => CaseEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'case_id' })
  case: CaseEntity;

  @Order()
  @Column({ type: 'uuid' })
  form_type_id: Uuid;

  @Order()
  @ManyToOne(() => FormTypeEntity)
  @JoinColumn({ name: 'form_type_id' })
  form_type: FormTypeEntity;

  @Column()
  sequence_order: number;

  @Order()
  @OneToMany(
    () => CaseFormMappingEntity,
    (caseMap) => caseMap.case_form_type_mapping,
  )
  case_form_mapping: CaseFormMappingEntity[];
}
