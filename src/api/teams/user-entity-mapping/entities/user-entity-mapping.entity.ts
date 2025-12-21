import { Uuid } from 'src/common/types/common.type';
import {
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  Column,
} from 'typeorm';
import { Order } from 'src/infra/database/decorators/order.decorator';
import { UserEntityMappingGroupEntity } from './user-entity-mapping-group.entity';
import { EntityLevelEntity } from 'src/api/entity-hierarchy-module/entity-level/entities/entity-level.entity';
import { EntityHierarchyEntity } from 'src/api/entity-hierarchy-module/entity-hierarchy/entities/entity-hierarchy.entity';

@Entity('user_entity_mapping')
export class UserEntityMappingEntity {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Column({ type: 'uuid' })
  user_entity_mapping_group_id: Uuid;

  @ManyToOne(() => UserEntityMappingGroupEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_entity_mapping_group_id' })
  user_entity_mapping_group: UserEntityMappingGroupEntity;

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
