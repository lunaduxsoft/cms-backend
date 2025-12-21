import { FormTypeEntity } from 'src/api/masters/form-type/entities/form-type.entity';
import { GroupEntity } from 'src/api/teams/groups/entities/group.entity';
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
  PrimaryColumn,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { InvestigationConfigurationFormMappingEntity } from './investigation-configuration-form-mapping.entity';

@Entity('investigation_configuration')
export class InvestigationConfigurationEntity extends BaseModel {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column()
  is_enabled: boolean;

  @Order()
  @Column()
  form_type_id: Uuid;

  @Order()
  @ManyToOne(() => FormTypeEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'form_type_id' })
  form_type: FormTypeEntity;

  @Order()
  @Column({ default: true })
  is_group_mapped: boolean;

  @Order()
  @Column({ nullable: true })
  group_id: Uuid;

  @Order()
  @ManyToOne(() => GroupEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'group_id' })
  group?: GroupEntity;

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

  @Order()
  @OneToMany(
    () => InvestigationConfigurationFormMappingEntity,
    (investigationConfig) => investigationConfig.investigation_configuration,
  )
  investigation_configuration_form_mapping: InvestigationConfigurationFormMappingEntity[];
}
