import { FormEntity } from 'src/api/forms-and-fields/form/entities/form.entity';
import { FormTypeEntity } from 'src/api/masters/form-type/entities/form-type.entity';
import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { Uuid } from 'src/common/types/common.type';
import { Order } from 'src/infra/database/decorators/order.decorator';
import { BaseModel } from 'src/infra/database/models/base.model';
import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';

@Entity('notice_configuration')
export class NoticeConfigurationEntity extends BaseModel {
  @Order()
  @PrimaryColumn({ type: 'boolean', default: true })
  id: boolean = true;

  @Order()
  @Column()
  is_enabled: boolean;

  @Order()
  @Column()
  form_type_id: Uuid;

  @Order()
  @ManyToOne(() => FormTypeEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'form_type_id' })
  form_type: FormTypeEntity;

  @Order()
  @Column()
  form_id: Uuid;

  @Order()
  @ManyToOne(() => FormEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'form_id' })
  form: FormEntity;

  @Order()
  @Column()
  is_inside_case: boolean;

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
