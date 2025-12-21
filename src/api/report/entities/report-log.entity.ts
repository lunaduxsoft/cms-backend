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
import { ReportEntity } from './report.entity';
import { ReportStatus } from 'src/constants/enums/system.enums';

@Entity('report_log')
export class ReportLogEntity extends BaseModel {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @ManyToOne(() => ReportEntity)
  @JoinColumn({ name: 'report_id' })
  report: ReportEntity;

  @Order()
  @Column({
    type: 'text',
    enum: ReportStatus,
    default: ReportStatus.PENDING,
  })
  status: ReportStatus;

  @Order()
  @Column({ type: 'jsonb', nullable: true })
  formatted_data: any;

  @Order()
  @Column({ type: 'jsonb', nullable: true })
  report_data: any;

  @Order()
  @Column({ type: 'text', nullable: true })
  excel_buffer_base64: string;

  @Order()
  @Column({ type: 'text', nullable: true })
  error_message: string;

  @Order()
  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'created_by', referencedColumnName: 'id' })
  created: UserEntity;
}
