import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { BulkUploadAuditLogEntity } from './entities/bulk-upload-audit-log.entity';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { Uuid } from 'src/common/types/common.type';
import { ExcelRowAuditLogErrorDto } from 'src/common/dto/validated-excel-result.dto';

@Injectable()
export class BulkUploadAuditLogService {
  private readonly logger = new Logger(BulkUploadAuditLogService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async log(
    tenantConnection: DataSource,
    logs: ExcelRowAuditLogErrorDto[],
    user: MinimalUserDto,
    auditSummaryId?: Uuid,
  ): Promise<void> {
    try {
      const auditLogReposiotry = this.repositoryProvider.getRepository(
        tenantConnection,
        BulkUploadAuditLogEntity,
      );

      const payload = logs.map((log) => ({
        entity_type: log.entityType,
        row_number: log.rowNumber,
        // row_data: log.rowData,
        error_message: log.errorMessage,
        summary_id: auditSummaryId,
        created: { id: user.id },
      }));
      // this.logger.debug('payload :', payload);

      await auditLogReposiotry.insert(payload);
    } catch (error) {
      logError(
        'Failed to add error logs to Bulk Upload Audit Logs',
        this.logger,
        error,
      );
      throw new InternalServerErrorException(
        'Failed to add error logs to Bulk Upload Audit Logs',
      );
    }
  }
}
