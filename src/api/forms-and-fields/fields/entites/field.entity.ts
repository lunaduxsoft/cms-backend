import { Order } from 'src/infra/database/decorators/order.decorator';
import { BaseModel } from 'src/infra/database/models/base.model';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { FieldOptionEntity } from './field-option.entity';
import { Uuid } from 'src/common/types/common.type';
import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { FieldType } from 'src/constants/enums/form-fields.enum';

@Entity('field')
export class FieldEntity extends BaseModel {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  // @Order()
  // @Column({
  //   type: 'text',
  //   enum: ProductType,
  // })
  // product_type: ProductType;

  @Order()
  @Column({ unique: true })
  name: string;

  @Order()
  @Column({
    type: 'text',
    nullable: true,
  })
  type: FieldType;

  @Order()
  @OneToMany(() => FieldOptionEntity, (option) => option.field, {
    cascade: true,
  })
  options?: FieldOptionEntity[];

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
}
