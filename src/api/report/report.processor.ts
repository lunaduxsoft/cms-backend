import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { ReportService } from './report.service';
import { DataSource } from 'typeorm';
import { TenantConnectionService } from '../multi-tenancy/tenant-connection.service';
import {
  EmailTemplateType,
  ReportStatus,
} from 'src/constants/enums/system.enums';
import { Uuid } from 'src/common/types/common.type';
import { PlaceholderContextDto } from '../email-template/dto/placeholder/placeholder-context.dto';
import { getConfig } from 'src/infra/config/app.config';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';

interface ReportJobData {
  logId: string;
  reportId: string;
  tenantSchema: string;
  user: MinimalUserDto;
}

@Processor('report-generation')
export class ReportProcessor extends WorkerHost {
  constructor(
    private readonly reportService: ReportService,
    private readonly tenantConnectionService: TenantConnectionService,
  ) {
    super();
  }

  async process(job: Job<ReportJobData>) {
    const { logId, reportId, tenantSchema, user } = job.data;
    let tenantConnection: DataSource;

    try {
      const tenantConnection: DataSource =
        await this.tenantConnectionService.createTenantConnection(tenantSchema);

      const queryRunner = tenantConnection.createQueryRunner();
      await queryRunner.connect();
      await queryRunner.startTransaction();

      await this.reportService.updateLog(tenantConnection, logId as Uuid, {
        status: ReportStatus.IN_PROGRESS,
      });

      // Generate the report
      const generatedReportData = await this.reportService.generate(
        tenantConnection,
        reportId as Uuid,
      );
      console.log('pranit :' + generatedReportData);
      // Convert buffer to base64 string
      const excelBufferBase64 =
        generatedReportData.excelBuffer.toString('base64');

      // Update status to COMPLETED
      await this.reportService.updateLog(tenantConnection, logId as Uuid, {
        status: ReportStatus.COMPLETED,
        formatted_data: generatedReportData.formatted_data,
        report_data: generatedReportData.report_data,
        excel_buffer_base64: excelBufferBase64,
      });

      return { success: true, logId };
    } catch (error) {
      if (tenantConnection) {
        await this.reportService.updateLog(tenantConnection, logId as Uuid, {
          status: ReportStatus.FAILED,
          error_message: error.message,
        });
      }
      throw error;
    }
  }
}
