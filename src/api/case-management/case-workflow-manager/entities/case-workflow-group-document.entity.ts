import {
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  Column,
  OneToMany,
} from 'typeorm';
import { Uuid } from 'src/common/types/common.type';
import { Order } from 'src/infra/database/decorators/order.decorator';
import { CaseWorkflowGroupLevelEntity } from './case-workflow-group-level.entity';
import { CaseEntity } from 'src/api/case-management/case/entities/case.entity';
import { CaseDocumentEntity } from 'src/api/case-management/case-document/entities/case-document.entity';

@Entity('case_workflow_group_document')
export class CaseWorkflowGroupDocumentEntity {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column({ type: 'uuid', nullable: true })
  case_id: Uuid;

  @Order()
  @ManyToOne(() => CaseEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'case_id' })
  case: CaseEntity;

  @Order()
  @Column({ type: 'uuid' })
  case_group_level_id: Uuid;

  @Order()
  @ManyToOne(() => CaseWorkflowGroupLevelEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'case_group_level_id' })
  case_group_level: CaseWorkflowGroupLevelEntity;

  @Order()
  @Column()
  name: string;

  @Order()
  @Column({ nullable: true })
  description: string;

  @Order()
  @Column()
  isMandatory: boolean;

  @Order()
  @Column({ nullable: true })
  is_uploaded: boolean;

  @Order()
  @Column({ type: 'uuid' })
  workflow_group_document_id: Uuid;

  @Order()
  @OneToMany(
    () => CaseDocumentEntity,
    (caseDocument) => caseDocument.case_group_document,
  )
  case_document: CaseDocumentEntity[];
}
