import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { Uuid } from 'src/common/types/common.type';
import { Order } from 'src/infra/database/decorators/order.decorator';
import { BaseModel } from 'src/infra/database/models/base.model';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { WorkflowGroupLevelEntity } from '../../workflow-group-level/entities/workflow-group-level.entity';

@Entity('workflow_group_default_cta')
@Unique(['workflow_group', 'cta'])
export class WorkflowGroupDefaultCtaEntity extends BaseModel {
  @Order()
  @Column()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column()
  workflow_group_id: Uuid;

  @Order()
  @ManyToOne(() => WorkflowGroupLevelEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'workflow_group_id', referencedColumnName: 'id' })
  workflow_group: WorkflowGroupLevelEntity;

  @Order()
  @Column('text', { array: true })
  cta: string[];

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
}
