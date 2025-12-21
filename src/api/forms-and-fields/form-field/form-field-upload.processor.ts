import { DataSource } from 'typeorm';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { TenantConnectionService } from 'src/api/multi-tenancy/tenant-connection.service';
import { FormFieldService } from './form-field.service';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { Uuid } from 'src/common/types/common.type';
import { Logger } from '@nestjs/common';

@Processor('formfield-bulk-upload-queue')
export class FormFieldUploadProcessor extends WorkerHost {
  private readonly logger = new Logger(FormFieldUploadProcessor.name);

  constructor(
    private readonly tenantConnectionService: TenantConnectionService,
    private readonly formFieldService: FormFieldService,
  ) {
    super();
  }

  async process(
    job: Job<{
      tenantSchema: string;
      pageId: Uuid;
      rows: any[];
      user: MinimalUserDto;
    }>,
  ) {
    if (!job?.data?.rows?.length || !job?.data?.tenantSchema) {
      this.logger.warn(`Invalid job data: ${JSON.stringify(job?.data)}`);
      return;
    }

    const { tenantSchema, pageId, rows, user } = job.data;

    const tenantConnection: DataSource =
      await this.tenantConnectionService.createTenantConnection(tenantSchema);

    await this.formFieldService.processBulkFormFieldRows(
      tenantConnection,
      pageId,
      rows,
      user,
    );
  }
}
