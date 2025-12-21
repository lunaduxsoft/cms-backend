import { Uuid } from 'src/common/types/common.type';
import { Order } from 'src/infra/database/decorators/order.decorator';
import { BaseModel } from 'src/infra/database/models/base.model';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { CaseEntity } from 'src/api/case-management/case/entities/case.entity';
import { UserEntity } from 'src/api/teams/users/entities/user.entity';

@Entity('case_remark')
export class CaseRemarkEntity extends BaseModel {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column({ type: 'uuid' })
  case_id: Uuid;

  @Order()
  @ManyToOne(() => CaseEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'case_id', referencedColumnName: 'id' })
  case: CaseEntity;

  @Order()
  @Column()
  remark: string;

  @Order()
  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'created_by', referencedColumnName: 'id' })
  created: UserEntity;
}
