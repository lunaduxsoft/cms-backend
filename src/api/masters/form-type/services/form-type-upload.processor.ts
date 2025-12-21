import { DataSource } from 'typeorm';
import { FormTypeService } from './form-type.service';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { TenantConnectionService } from 'src/api/multi-tenancy/tenant-connection.service';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { FormTypeBulkUploadService } from './form-type-upload.service';

@Processor('bulk-upload-form-type')
export class FormTypeUploadProcessor extends WorkerHost {
  constructor(
    private readonly tenantConnectionService: TenantConnectionService,
    private readonly formTypeBulkUploadService: FormTypeBulkUploadService,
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

    await this.formTypeBulkUploadService.processBulkFormTypeRows(
      tenantConnection,
      rows,
      user,
    );
  }
}
