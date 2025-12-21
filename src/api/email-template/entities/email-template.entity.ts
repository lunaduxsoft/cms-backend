import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { Uuid } from 'src/common/types/common.type';
import { Order } from 'src/infra/database/decorators/order.decorator';
import { BaseModel } from 'src/infra/database/models/base.model';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Index,
} from 'typeorm';
import { EmailTemplateType } from 'src/constants/enums/system.enums';

@Entity('email_template')
@Index(['template_type', 'is_active'])
export class EmailTemplateEntity extends BaseModel {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column()
  template_type: string;

  @Order()
  @Column()
  subject: string;

  @Order()
  @Column({ type: 'text' })
  body: string;

  @Order()
  @Column({ type: 'json', nullable: true })
  placeholders: string[];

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
