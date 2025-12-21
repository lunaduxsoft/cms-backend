import { DataSource } from 'typeorm';
import { InvestigationStageService } from './investigation-stage.service';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { TenantConnectionService } from 'src/api/multi-tenancy/tenant-connection.service';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';

@Processor('bulk-upload-investigation-stage')
export class InvestigationStageUploadProcessor extends WorkerHost {
  constructor(
    private readonly tenantConnectionService: TenantConnectionService,
    private readonly investigationStageService: InvestigationStageService,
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

    await this.investigationStageService.processBulkInvestigationStageRows(
      tenantConnection,
      rows,
      user,
    );
  }
}
