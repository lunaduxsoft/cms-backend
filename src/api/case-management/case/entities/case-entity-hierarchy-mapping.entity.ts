import { Uuid } from 'src/common/types/common.type';
import {
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  Column,
  Unique,
} from 'typeorm';
import { CaseEntity } from './case.entity';
import { EntityLevelEntity } from 'src/api/entity-hierarchy-module/entity-level/entities/entity-level.entity';
import { EntityHierarchyEntity } from 'src/api/entity-hierarchy-module/entity-hierarchy/entities/entity-hierarchy.entity';
import { Order } from 'src/infra/database/decorators/order.decorator';

@Unique(['case', 'level_hierarchy'])
@Entity('case_entity_hierarchy_mapping')
export class CaseEntityHierarchyMappingEntity {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column({ type: 'uuid' })
  case_id: Uuid;

  @Order()
  @ManyToOne(() => CaseEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'case_id', referencedColumnName: 'id' })
  case: CaseEntity;

  @Order()
  @Column()
  level_hierarchy_id: number;

  @Order()
  @ManyToOne(() => EntityLevelEntity)
  @JoinColumn({
    name: 'level_hierarchy_id',
    referencedColumnName: 'level_hierarchy',
  })
  level_hierarchy: EntityLevelEntity;

  @Order()
  @Column({ type: 'uuid' })
  entity_id: Uuid;

  @Order()
  @ManyToOne(() => EntityHierarchyEntity)
  @JoinColumn({ name: 'entity_id', referencedColumnName: 'id' })
  entity: EntityHierarchyEntity;
}
