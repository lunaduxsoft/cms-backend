import { ClientEntity } from 'src/api/client-setup/entities/client.entity';
import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { Uuid } from 'src/common/types/common.type';
import { Order } from 'src/infra/database/decorators/order.decorator';
import { BaseModel } from 'src/infra/database/models/base.model';
import { Column, Entity, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { PrimaryGeneratedColumn } from 'typeorm/decorator/columns/PrimaryGeneratedColumn';
import { StateEntity } from '../../state/entities/state.entity';

@Entity('country')
export class CountryEntity extends BaseModel {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column({ unique: true })
  name: string;

  @Order()
  @Column()
  short_name: string;

  @Order()
  @Column()
  country_code: string;

  @Order()
  @Column({ nullable: true })
  timezone: string;

  @Order()
  @Column({ nullable: true })
  utc_offset: string;

  @Order()
  @Column({ nullable: true })
  reference_id: string;

  @Order()
  @Column({ default: true })
  is_active: boolean;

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

  @OneToMany(
    () => StateEntity,
    (state: StateEntity) => {
      state.country;
    },
  )
  states: StateEntity[];

  @OneToMany(() => ClientEntity, (client) => client.country)
  clients: ClientEntity[];
}
