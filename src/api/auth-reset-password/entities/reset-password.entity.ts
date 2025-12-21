import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { Uuid } from 'src/common/types/common.type';
import { Order } from 'src/infra/database/decorators/order.decorator';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('reset_password_token')
export class ResetPasswordTokenEntity {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column()
  token_hash: string;

  @Order()
  @Column({ type: 'timestamptz' })
  expires_at: Date;

  @Order()
  @Column({ type: 'timestamptz', nullable: true })
  used_at?: Date;

  @Order()
  @Column({ default: false })
  isUsed: boolean;

  @Order()
  @CreateDateColumn({
    type: 'timestamptz',
    default: () => 'NOW()',
    nullable: false,
  })
  created_at: Date;

  @Order()
  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'created_by', referencedColumnName: 'id' })
  created: UserEntity;

  @ManyToOne(() => UserEntity, { nullable: true, onDelete: 'CASCADE' })
  @JoinColumn({
    name: 'user_id',
    referencedColumnName: 'id',
  })
  user: UserEntity;
}
