import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { Uuid } from 'src/common/types/common.type';
import { Order } from 'src/infra/database/decorators/order.decorator';
import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  ManyToOne,
  CreateDateColumn,
  JoinColumn,
} from 'typeorm';

@Entity('invite_user')
export class InviteUserEntity {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column({ unique: true })
  invite_token: string;

  @Order()
  @Column()
  email: string;

  @Order()
  @Column({ default: false })
  isAccepted: boolean;

  @Order()
  @Column({ nullable: true })
  accepted_at?: Date;

  @Order()
  @CreateDateColumn({
    type: 'timestamptz',
    default: () => 'NOW()',
    nullable: false,
  })
  created_at: Date;

  @Order()
  @Column({ type: 'timestamp', nullable: true })
  expires_at: Date;

  @ManyToOne(() => UserEntity, { nullable: true, onDelete: 'CASCADE' })
  @JoinColumn({
    name: 'user_id',
    referencedColumnName: 'id',
  })
  user?: UserEntity;
}
