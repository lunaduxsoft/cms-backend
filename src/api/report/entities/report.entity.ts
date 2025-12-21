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
import { ReportConditionEntity } from './report-condition.entity';
import { ReportColumnEntity } from './report-column.entity';
import { ReportCaseDetailsEntity } from './report-case-details.entity';
import { FormTypeEntity } from 'src/api/masters/form-type/entities/form-type.entity';
import { FormEntity } from 'src/api/forms-and-fields/form/entities/form.entity';
import { ReportFormMappingEntity } from './report-form-mapping.entity';

@Entity('report')
export class ReportEntity extends BaseModel {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column({ unique: true })
  name: string;

  @Order()
  @Column({ nullable: true })
  description: string;

  @Order()
  @ManyToOne(() => FormTypeEntity)
  @JoinColumn({ name: 'form_type_id' })
  form_type: FormTypeEntity;

  @Order()
  @ManyToOne(() => FormEntity)
  @JoinColumn({ name: 'form_id' })
  form: FormEntity;

  @Order()
  @Column({ nullable: true })
  criteria_pattern: string;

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

  @OneToMany(() => ReportConditionEntity, (condition) => condition.report)
  report_condition: ReportConditionEntity[];

  @OneToMany(() => ReportColumnEntity, (column) => column.report)
  report_columns: ReportColumnEntity[];

  @OneToMany(() => ReportCaseDetailsEntity, (caseDetails) => caseDetails.report)
  case_details: ReportCaseDetailsEntity[];

  @OneToMany(() => ReportFormMappingEntity, (mapping) => mapping.report)
  form_mappings: ReportFormMappingEntity[]; // <-- New list of selected forms
}
