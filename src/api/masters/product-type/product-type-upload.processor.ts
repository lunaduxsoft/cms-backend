import { DataSource } from 'typeorm';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { TenantConnectionService } from 'src/api/multi-tenancy/tenant-connection.service';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { ProductTypeService } from './product-type.service';
import { Job } from 'bullmq';

@Processor('bulk-upload-product-type')
export class ProductTypeUploadProcessor extends WorkerHost {
  constructor(
    private readonly tenantConnectionService: TenantConnectionService,
    private readonly productTypeService: ProductTypeService,
  ) {
    super();
  }

  async process(
    job: Job<{
      tenantSchema: string;
      rows: any[];
      user: MinimalUserDto;
    }>,
  ) {
    const { tenantSchema, rows, user } = job.data;

    const tenantConnection: DataSource =
      await this.tenantConnectionService.createTenantConnection(tenantSchema);

    await this.productTypeService.processBulkProductTypeRows(
      tenantConnection,
      rows,
      user,
    );
  }
}
