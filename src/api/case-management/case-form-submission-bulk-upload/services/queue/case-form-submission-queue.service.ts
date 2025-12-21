import { DataSource } from 'typeorm';
import { TenantConnectionService } from 'src/api/multi-tenancy/tenant-connection.service';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Uuid } from 'src/common/types/common.type';
import { CaseFormSubmissionUploadService } from '../case-form-submission-upload.service';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CaseFormBulkUploadDto } from '../../dto/case-form-submission-upload.dto';
import { InternalServerErrorException, Logger } from '@nestjs/common';
import { logError } from 'src/utils/helper-functions/error-logger.util';

@Processor('bulk-upload-form-submission')
export class CaseFormSubmissionQueueService extends WorkerHost {
  private readonly logger = new Logger(CaseFormSubmissionQueueService.name);

  constructor(
    private readonly tenantConnectionService: TenantConnectionService,
    private readonly caseFormSubmissionBulkUploadService: CaseFormSubmissionUploadService,
  ) {
    super();
  }

  async process(
    job: Job<{
      tenantSchema: string;
      rows: any[];
      body: CaseFormBulkUploadDto;
      user: MinimalUserDto;
      auditSummaryId: Uuid;
    }>,
  ) {
    const { tenantSchema, rows, body, user, auditSummaryId } = job.data;

    const tenantConnection: DataSource =
      await this.tenantConnectionService.createTenantConnection(tenantSchema);
    try {
      await this.caseFormSubmissionBulkUploadService.processBulkFormSubmissionRows(
        tenantConnection,
        rows,
        body,
        user,
        auditSummaryId,
      );
    } catch (error) {
      logError(`Job ${job.id} failed`, this.logger, error);
      throw new InternalServerErrorException(
        `Failed to process job with id ${job.id}`,
      );
    }
  }
}
