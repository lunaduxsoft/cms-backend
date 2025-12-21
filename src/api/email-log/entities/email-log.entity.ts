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
} from 'typeorm';
import {
  EmailStatus,
  EmailTemplateType,
} from 'src/constants/enums/system.enums';

@Entity('email_log')
export class EmailLogEntity extends BaseModel {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column()
  recipient_email: string;

  @Order()
  @Column()
  subject: string;

  @Order()
  @Column()
  body: string;

  @Order()
  @Column({
    type: 'text',
    default: EmailStatus.PENDING,
  })
  status: EmailStatus;

  // @Order()
  // @Column({ nullable: true })
  // user_id: Uuid;

  // @Order()
  // @ManyToOne(() => UserEntity)
  // @JoinColumn({ name: 'user_id', referencedColumnName: 'id' })
  // user: UserEntity;

  @Order()
  @Column({ nullable: true })
  error_message: string;
}
