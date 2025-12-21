import { CountryEntity } from 'src/api/masters/country/entities/country.entity';
import { StateEntity } from 'src/api/masters/state/entities/state.entity';
import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { Uuid } from 'src/common/types/common.type';
import {
  ClientInfrastructure,
  ClientStatus,
  EncryptionApproach,
} from 'src/constants/enums/system.enums';
import { Order } from 'src/infra/database/decorators/order.decorator';
import { BaseModel } from 'src/infra/database/models/base.model';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('client')
export class ClientEntity extends BaseModel {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column()
  name: string;

  @Order()
  @Column()
  domain_name: string;

  @Order()
  @ManyToOne(() => CountryEntity, (country) => country.clients, {
    nullable: false,
  })
  @JoinColumn({ name: 'country_id' })
  country: CountryEntity;

  @Order()
  @ManyToOne(() => StateEntity, (state) => state.clients, {
    nullable: false,
  })
  @JoinColumn({ name: 'state_id' })
  state: StateEntity;

  @Order()
  @Column()
  city: string;

  @Order()
  @Column()
  zipcode: string;

  @Order()
  @Column()
  address: string;

  @Order()
  @Column()
  website: string;

  // @Order(11)
  // @ManyToOne(() => SubscriptionPlanEntity, (plan) => plan.clients, {
  //   eager: true,
  // })
  // @JoinColumn({ name: 'subscription_plan_id' })
  subscription_plan: Uuid;

  @Order()
  @Column({ type: 'text' })
  infrastructure: ClientInfrastructure;

  @Order()
  @Column({ type: 'text' })
  encryption_approach: EncryptionApproach;

  @Order()
  @Column()
  poc_name: string;

  @Order()
  @Column({ unique: true })
  poc_email: string;

  @Order()
  @Column()
  poc_mobile_number: string;

  @Order()
  @Column()
  poc_designation: string;

  @Order()
  @Column({ type: 'text' })
  status: ClientStatus;

  @Order()
  @Column({ nullable: true })
  logo_key: string;

  @Order()
  @Column({ nullable: true })
  logo_mimetype: string;

  // @Order()
  // @Column({ default: false })
  // uploaded_via_presigned_url: boolean;

  @Order()
  @ManyToOne(() => UserEntity, { nullable: true })
  @JoinColumn({
    name: 'updated_by',
    referencedColumnName: 'id',
  })
  updated: UserEntity;
}
