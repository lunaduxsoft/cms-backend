import { CaseEntity } from 'src/api/case-management/case/entities/case.entity';
import { Order } from 'src/infra/database/decorators/order.decorator';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  JoinColumn,
  ManyToOne,
  OneToMany,
  CreateDateColumn,
} from 'typeorm';
import { CaseWorkflowGroupLevelEntity } from './case-workflow-group-level.entity';
import { Uuid } from 'src/common/types/common.type';

@Entity('case_workflow')
export class CaseWorkflowEntity {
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
  workflow_id: Uuid;

  @Order()
  @Column()
  name: string;

  @Order()
  @Column({ nullable: true })
  description: string;

  @Order()
  @Column({ nullable: true })
  trigger_event: string;

  @CreateDateColumn({
    type: 'timestamptz',
    default: () => 'NOW()',
    nullable: false,
  })
  created_at: Date;

  @Order()
  @OneToMany(
    () => CaseWorkflowGroupLevelEntity,
    (group) => group.case_workflow,
    {
      cascade: true,
    },
  )
  case_group_level: CaseWorkflowGroupLevelEntity[];
}
