import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { Uuid } from 'src/common/types/common.type';
import { Order } from 'src/infra/database/decorators/order.decorator';
import { BaseModel } from 'src/infra/database/models/base.model';
import {
  Column,
  Entity,
  JoinColumn,
  JoinTable,
  ManyToMany,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { EntityLevelEntity } from '../../entity-level/entities/entity-level.entity';

@Entity('entity_hierarchy')
export class EntityHierarchyEntity extends BaseModel {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column({ nullable: true })
  reference_id: string;

  @Order()
  @Column({ unique: true })
  name: string;

  @Order()
  @Column({ default: true })
  is_active: boolean;

  @Order()
  @ManyToMany(
    () => EntityHierarchyEntity,
    (entity) => {
      entity.parent_entity;
    },
  )
  @JoinTable({
    name: 'entity_hierarchy_mapping',
    joinColumn: { name: 'parent_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'child_id', referencedColumnName: 'id' },
  })
  child_entity: EntityHierarchyEntity[];

  @Order()
  @ManyToMany(() => EntityHierarchyEntity, (entity) => entity.child_entity)
  parent_entity: EntityHierarchyEntity[];

  @Order()
  @Column()
  level_hierarchy_id: number;

  @Order()
  @ManyToOne(() => EntityLevelEntity, { onDelete: 'CASCADE' })
  @JoinColumn({
    name: 'level_hierarchy_id',
    referencedColumnName: 'level_hierarchy',
  })
  level_hierarchy: EntityLevelEntity;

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
