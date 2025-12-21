import { Order } from 'src/infra/database/decorators/order.decorator';
import { BaseModel } from 'src/infra/database/models/base.model';
import {
  Column,
  Entity,
  JoinColumn,
  JoinTable,
  ManyToMany,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { PageEntity } from '../../page/entities/page.entity';
import { Uuid } from 'src/common/types/common.type';
import { FormTypeEntity } from 'src/api/masters/form-type/entities/form-type.entity';
import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { FormSubmissionEntity } from 'src/api/form-submission-module/form-submission/entities/form-submission.entity';
import { FormEntryType, FormType } from 'src/constants/enums/form-fields.enum';
import { ProductKey } from 'src/constants/enums/system.enums';

@Entity('form')
export class FormEntity extends BaseModel {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column({ type: 'text', default: ProductKey.FRAUD_SENTINEL })
  product_key: ProductKey;

  @Order()
  @Column({ type: 'text', default: FormType.FORM })
  type: FormType;

  @Order()
  @Column({ unique: true })
  name: string;

  @Order()
  @Column({ nullable: true })
  description?: string;

  @Order()
  @Column({ default: '1.0' })
  version: string;

  @Order()
  @Column({ type: 'text', default: FormEntryType.MULTIPLE })
  form_entry_type: FormEntryType;

  @Order()
  @Column({ default: true })
  is_active: boolean;

  @ManyToMany(() => FormTypeEntity, (formType) => formType.forms)
  @JoinTable({
    name: 'form_type_mapping',
    joinColumn: { name: 'form_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'form_type_id', referencedColumnName: 'id' },
  })
  form_types: FormTypeEntity[];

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

  @Order()
  @OneToMany(() => PageEntity, (page) => page.form)
  pages: PageEntity[];

  @Order()
  @OneToMany(
    () => FormSubmissionEntity,
    (formSubmission) => formSubmission.form,
  )
  form_submission: FormSubmissionEntity[];
}
