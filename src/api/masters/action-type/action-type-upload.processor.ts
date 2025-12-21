import { DataSource } from 'typeorm';
import { ActionTypeService } from './action-type.service';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { TenantConnectionService } from 'src/api/multi-tenancy/tenant-connection.service';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';

@Processor('bulk-upload-action-type')
export class ActionTypeUploadProcessor extends WorkerHost {
  constructor(
    private readonly tenantConnectionService: TenantConnectionService,
    private readonly actionTypeService: ActionTypeService,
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

    await this.actionTypeService.processBulkActionTypeRows(
      tenantConnection,
      rows,
      user,
    );
  }
}
