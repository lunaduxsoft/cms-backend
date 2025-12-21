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
import { CaseEntityHierarchyMappingEntity } from './case-entity-hierarchy-mapping.entity';
import { CaseFormTypeMappingEntity } from './case-form-type-mapping.entity';
import { ProductTypeEntity } from 'src/api/masters/product-type/entities/product-type.entity';
import { FormSubmissionEntity } from 'src/api/form-submission-module/form-submission/entities/form-submission.entity';
import { CaseRemarkEntity } from 'src/api/case-management/case-remark/entities/case-remark.entity';
import { IncidentCategorizationEntity } from 'src/api/masters/incident-categorization/entity/incident-categorization.entity';
import { CaseStatusEntity } from 'src/api/masters/case-status/entities/case-status.entity';
import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { CaseSubStatusEntity } from 'src/api/case-management-workspace/case-sub-status/entities/case-sub-status.entity';
import { CaseAssignmentEntity } from './case-assignment.entity';
import { CaseWorkflowGroupDocumentEntity } from '../../case-workflow-manager/entities/case-workflow-group-document.entity';
import { CaseWorkflowGroupLevelEntity } from '../../case-workflow-manager/entities/case-workflow-group-level.entity';
import { CaseWorkflowUserLevelEntity } from '../../case-workflow-manager/entities/case-workflow-user-level.entity';
import { CaseWorkflowEntity } from '../../case-workflow-manager/entities/case-workflow.entity';

@Entity('case')
export class CaseEntity extends BaseModel {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column({ unique: true, nullable: true })
  case_id: string;

  @Order()
  @Column({ nullable: true })
  reference_id?: string;

  @Order()
  @Column({ type: 'uuid' })
  product_type_id: Uuid;

  @Order()
  @ManyToOne(() => ProductTypeEntity)
  @JoinColumn({ name: 'product_type_id', referencedColumnName: 'id' })
  product_type: ProductTypeEntity;

  @Order()
  @Column({ default: false })
  is_quick_add: boolean;

  @Order()
  @Column({ type: 'uuid', nullable: true })
  incident_categorization_id?: Uuid;

  @Order()
  @ManyToOne(() => IncidentCategorizationEntity)
  @JoinColumn({
    name: 'incident_categorization_id',
    referencedColumnName: 'id',
  })
  incident_categorization?: IncidentCategorizationEntity;

  @Order()
  @Column({ default: true })
  is_active: boolean;

  @Order()
  @Column({ type: 'uuid', nullable: true })
  case_status_id?: Uuid;

  @Order()
  @ManyToOne(() => CaseStatusEntity)
  @JoinColumn({
    name: 'case_status_id',
    referencedColumnName: 'id',
  })
  case_status?: CaseStatusEntity;

  @Order()
  @Column({ type: 'uuid', nullable: true })
  case_sub_status_id?: Uuid;

  @Order()
  @ManyToOne(() => CaseSubStatusEntity)
  @JoinColumn({
    name: 'case_sub_status_id',
    referencedColumnName: 'id',
  })
  case_sub_status?: CaseSubStatusEntity;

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

  @Order()
  @OneToMany(
    () => CaseAssignmentEntity,
    (caseAssignment) => caseAssignment.case,
  )
  case_assignment: CaseAssignmentEntity[];

  @Order()
  @OneToMany(() => CaseEntityHierarchyMappingEntity, (mapping) => mapping.case)
  entity_hierarchy_mapping: CaseEntityHierarchyMappingEntity[];

  @Order()
  @OneToMany(() => CaseFormTypeMappingEntity, (mapping) => mapping.case, {
    cascade: true,
  })
  case_form_type_mapping: CaseFormTypeMappingEntity[];

  @Order()
  @OneToMany(() => FormSubmissionEntity, (caseMap) => caseMap.case)
  form_submission: FormSubmissionEntity[];

  @Order()
  @OneToMany(() => CaseWorkflowEntity, (mapping) => mapping.case)
  case_workflow: CaseWorkflowEntity[];

  @Order()
  @OneToMany(() => CaseWorkflowGroupLevelEntity, (mapping) => mapping.case)
  case_group_level: CaseWorkflowGroupLevelEntity[];

  @Order()
  @OneToMany(() => CaseWorkflowUserLevelEntity, (mapping) => mapping.case)
  case_user_level: CaseWorkflowUserLevelEntity[];

  @Order()
  @OneToMany(() => CaseWorkflowGroupDocumentEntity, (document) => document.case)
  case_document: CaseWorkflowGroupDocumentEntity[];

  @Order()
  @OneToMany(() => CaseRemarkEntity, (remark) => remark.case)
  case_remark: CaseRemarkEntity[];
}
