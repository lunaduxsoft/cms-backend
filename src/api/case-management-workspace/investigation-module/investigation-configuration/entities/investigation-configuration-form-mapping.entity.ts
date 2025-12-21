import { FormEntity } from 'src/api/forms-and-fields/form/entities/form.entity';
import { Uuid } from 'src/common/types/common.type';
import {
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  Column,
} from 'typeorm';
import { Order } from 'src/infra/database/decorators/order.decorator';
import { InvestigationConfigurationEntity } from './investigation-configuration.entity';
2;
@Entity('investigation_configuration_form_mapping')
export class InvestigationConfigurationFormMappingEntity {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column()
  investigation_configuration_id: Uuid;

  @Order()
  @ManyToOne(() => InvestigationConfigurationEntity, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'investigation_configuration_id' })
  investigation_configuration: InvestigationConfigurationEntity;

  @Column()
  form_id: Uuid;

  @Order()
  @ManyToOne(() => FormEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'form_id' })
  form: FormEntity;
}
