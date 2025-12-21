import {
  BaseEntity,
  CreateDateColumn,
  DataSource,
  DeleteDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { getOrder, Order } from '../decorators/order.decorator';
import { plainToInstance } from 'class-transformer';

export abstract class BaseModel extends BaseEntity {
  @Order(9999)
  @CreateDateColumn({
    type: 'timestamptz',
    default: () => 'NOW()',
    nullable: false,
  })
  created_at: Date;

  @Order(9999)
  @UpdateDateColumn({
    type: 'timestamptz',
    default: () => 'NOW()',
    onUpdate: 'NOW()',
    nullable: false,
  })
  updated_at: Date;

  @Order(9999)
  @DeleteDateColumn({ type: 'timestamptz', nullable: true })
  deleted_at: Date;

  toDto<Dto>(dtoClass: new () => Dto): Dto {
    return plainToInstance(dtoClass, this);
  }

  static useDataSource(dataSource: DataSource) {
    BaseEntity.useDataSource.call(this, dataSource);
    const meta = dataSource.entityMetadatasMap.get(this);
    if (meta !== null) {
      // reorder columns here
      meta.columns = [...meta.columns].sort((x, y) => {
        const orderX = getOrder((x.target as any)?.prototype, x.propertyName);
        const orderY = getOrder((y.target as any)?.prototype, y.propertyName);
        return orderX - orderY;
      });
    }
  }
}
