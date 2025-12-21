import { CountryEntity } from 'src/api/masters/country/entities/country.entity';
import { GroupEntity } from 'src/api/teams/groups/entities/group.entity';
import { RoleEntity } from 'src/api/teams/role/entities/role.entity';
import { TimezoneEntity } from 'src/api/masters/timezone/entities/timezone.entity';
import { Uuid } from 'src/common/types/common.type';
import { UserInviteStatus, UserType } from 'src/constants/enums/system.enums';
import { Order } from 'src/infra/database/decorators/order.decorator';
import { BaseModel } from 'src/infra/database/models/base.model';
import {
  Column,
  Entity,
  JoinColumn,
  JoinTable,
  ManyToMany,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { UserEntityMappingGroupEntity } from '../../user-entity-mapping/entities/user-entity-mapping-group.entity';

@Entity('user')
export class UserEntity extends BaseModel {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column({ nullable: true, unique: true })
  employee_id: string;

  @Order()
  @Column({ nullable: true, unique: true })
  reference_id: string;

  @Order()
  @Column()
  first_name: string;

  @Order()
  @Column({ nullable: true })
  middle_name: string;

  @Order()
  @Column()
  last_name: string;

  @Order()
  @Column({ unique: true })
  email_id: string;

  @Order()
  @ManyToOne(() => CountryEntity, { nullable: true }) //make this false
  @JoinColumn({ name: 'country_id', referencedColumnName: 'id' })
  country: CountryEntity;

  @Order()
  @Column({ nullable: true })
  mobile_number: string;

  @Order()
  @Column()
  designation: string;

  @Order()
  @Column({ default: UserType.INTERNAL })
  user_type: string;

  @Order()
  @ManyToOne(() => TimezoneEntity, { nullable: true }) //make this false
  @JoinColumn({ name: 'timezone_id', referencedColumnName: 'id' })
  timezone: TimezoneEntity;

  @Order()
  @Column({ type: 'uuid', nullable: true })
  reporting_manager_id: Uuid;

  @Order()
  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'reporting_manager_id', referencedColumnName: 'id' })
  reporting_manager: UserEntity;

  @Order()
  @Column({ nullable: true })
  password: string;

  @Order()
  @Column({ default: true })
  is_active: boolean;

  @Order()
  @Column({ nullable: true })
  invite_link: string;

  @Order()
  @Column({
    default: UserInviteStatus.INVITE_NOT_SENT,
  })
  invite_status: string;

  @Order()
  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'created_by', referencedColumnName: 'id' })
  created: UserEntity;

  @Order()
  @ManyToOne(() => UserEntity)
  @JoinColumn({
    name: 'updated_by',
    referencedColumnName: 'id',
  })
  updated: UserEntity;

  @Order()
  @ManyToMany(() => RoleEntity, (role) => role.users)
  @JoinTable({
    name: 'user_roles',
    joinColumn: { name: 'user_id', referencedColumnName: 'id' }, // Foreign key for User
    inverseJoinColumn: { name: 'role_id', referencedColumnName: 'id' }, // Foreign key for Role
  })
  roles: RoleEntity[];

  @Order()
  @ManyToMany(() => GroupEntity, (group) => group.users)
  @JoinTable({
    name: 'user_groups',
    joinColumn: { name: 'user_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'group_id', referencedColumnName: 'id' },
  })
  groups: GroupEntity[];

  @Order()
  @OneToMany(
    () => UserEntityMappingGroupEntity,
    (entityMapping) => entityMapping.user,
  )
  user_entity_mapping_group: UserEntityMappingGroupEntity[];
}
