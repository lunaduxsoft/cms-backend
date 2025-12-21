import { CaseEntity } from 'src/api/case-management/case/entities/case.entity';
import { FormEntity } from 'src/api/forms-and-fields/form/entities/form.entity';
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

@Entity('notice_mapping')
export class NoticeMappingEntity extends BaseModel {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column({ type: 'uuid', nullable: true })
  case_id: Uuid;

  @Order()
  @ManyToOne(() => CaseEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'case_id', referencedColumnName: 'id' })
  case?: CaseEntity;

  @Order()
  @Column({ type: 'uuid' })
  form_id: Uuid;

  @Order()
  @ManyToOne(() => FormEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'form_id', referencedColumnName: 'id' })
  form: FormEntity;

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
