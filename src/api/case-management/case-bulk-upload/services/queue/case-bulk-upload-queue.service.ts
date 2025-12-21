import { DataSource } from 'typeorm';
import { TenantConnectionService } from 'src/api/multi-tenancy/tenant-connection.service';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { InternalServerErrorException, Logger } from '@nestjs/common';
import { CaseBulkUploadService } from '../upload/case-bulk-upload.service';
import { CaseBulkUploadRowDto } from '../../dto/case-bulk-upload.dto';
import { RemainingFormsDto } from 'src/api/case-management/case/dto/create-case.dto';
import { CaseFormMetaDto } from '../../dto/case-form-meta.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';

@Processor('bulk-upload-case-queue', { concurrency: 5 })
export class CaseBulkUploadQueueService extends WorkerHost {
  private readonly logger = new Logger(CaseBulkUploadQueueService.name);

  constructor(
    private readonly tenantConnectionService: TenantConnectionService,
    private readonly caseBulkUploadService: CaseBulkUploadService,
  ) {
    super();
  }

  async process(
    job: Job<{
      tenantSchema: string;
      processedRows: CaseBulkUploadRowDto[];
      formMetaData: CaseFormMetaDto;
      remainingFormsMetaData: RemainingFormsDto[];
      user: MinimalUserDto;
    }>,
  ) {
    const {
      tenantSchema,
      processedRows,
      formMetaData,
      remainingFormsMetaData,
      user,
    } = job.data;

    const tenantConnection: DataSource =
      await this.tenantConnectionService.createTenantConnection(tenantSchema);

    try {
      await this.caseBulkUploadService.processBulkCasesPipeline(
        tenantConnection,
        processedRows,
        formMetaData,
        remainingFormsMetaData,
        user,
      );
    } catch (error) {
      logError(`Job ${job.id} failed`, this.logger, error);
      throw new InternalServerErrorException(
        `Failed to process job with id ${job.id}`,
      );
    }
  }
}
