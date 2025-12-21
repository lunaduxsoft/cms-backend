import { DataSource } from 'typeorm';
import { MinimalUserDto } from './dto/minimal-user.dto';
import { TenantConnectionService } from 'src/api/multi-tenancy/tenant-connection.service';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { UserBulkUploadService } from './services/user-bulk-upload.service';
import { Uuid } from 'src/common/types/common.type';

@Processor('bulk-upload-user')
export class UserUploadQueueService extends WorkerHost {
  constructor(
    private readonly tenantConnectionService: TenantConnectionService,
    private readonly userBulkUploadService: UserBulkUploadService,
  ) {
    super();
  }

  async process(
    job: Job<{
      tenantSchema: string;
      rows: any[];
      user: MinimalUserDto;
      auditSummaryId: Uuid;
    }>,
  ) {
    const { tenantSchema, rows, user, auditSummaryId } = job.data;

    const tenantConnection: DataSource =
      await this.tenantConnectionService.createTenantConnection(tenantSchema);

    await this.userBulkUploadService.processBulkUserRows(
      tenantConnection,
      rows,
      user,
      auditSummaryId,
    );
  }
}
