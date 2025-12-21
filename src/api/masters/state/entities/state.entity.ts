import { ClientEntity } from 'src/api/client-setup/entities/client.entity';
import { CountryEntity } from 'src/api/masters/country/entities/country.entity';
import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { Uuid } from 'src/common/types/common.type';
import { Order } from 'src/infra/database/decorators/order.decorator';
import { BaseModel } from 'src/infra/database/models/base.model';
import { Column, Entity, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { PrimaryGeneratedColumn } from 'typeorm/decorator/columns/PrimaryGeneratedColumn';

@Entity('state')
export class StateEntity extends BaseModel {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column()
  name: string;

  @Order()
  @Column()
  state_code: string;

  @Order()
  @Column()
  country_name: string;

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

  @Order()
  @ManyToOne(() => CountryEntity, (country: CountryEntity) => country.states)
  @JoinColumn({ name: 'country_id' })
  country: CountryEntity;

  @Order()
  @OneToMany(() => ClientEntity, (client) => client.country)
  clients: ClientEntity[];
}
