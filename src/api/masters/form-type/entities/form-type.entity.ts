import { FormEntity } from 'src/api/forms-and-fields/form/entities/form.entity';
import { Uuid } from 'src/common/types/common.type';
import { Order } from 'src/infra/database/decorators/order.decorator';
import { BaseModel } from 'src/infra/database/models/base.model';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToMany,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { ProductKey } from 'src/constants/enums/system.enums';

@Entity('form_type')
export class FormTypeEntity extends BaseModel {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column({ type: 'text', default: ProductKey.FRAUD_SENTINEL })
  product_key: ProductKey;

  @Order()
  @Column({ nullable: true })
  reference_id: string;

  @Order()
  @Column({ unique: true })
  name: string;

  @Order()
  @Column({ nullable: true })
  description: string;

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

  @ManyToMany(() => FormEntity, (form) => form.form_types)
  forms: FormEntity[];
}
