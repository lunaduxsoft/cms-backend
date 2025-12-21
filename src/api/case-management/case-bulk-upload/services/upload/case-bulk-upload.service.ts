import {
  Injectable,
  Logger,
  InternalServerErrorException,
  HttpException,
  NotFoundException,
} from '@nestjs/common';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { ExcelRowAuditLogErrorDto } from 'src/common/dto/validated-excel-result.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { DataSource } from 'typeorm';
import { CaseBulkUploadProcessorService } from '../excel-preprocessor/case-bulk-upload-preprocessor.service';
import { CaseBulkUploadRowDto } from '../../dto/case-bulk-upload.dto';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';
import { Uuid } from 'src/common/types/common.type';
import * as XLSX from 'xlsx';
import { CaseFormMetaDto } from '../../dto/case-form-meta.dto';
import {
  CreateCaseDto,
  RemainingFormsDto,
} from 'src/api/case-management/case/dto/create-case.dto';
import { CaseBulkUploadUtilsService } from './case-bulk-upload-utils.service';
import { CaseTemplateGenerationUtilsService } from '../template-generation/case-template-generation-utils.service';
import { BulkUploadEntityType } from 'src/constants/enums/system.enums';
import { BulkUploadAuditLogService } from 'src/api/bulk-upload-audit/bulk-upload-audit-log/bulk-upload-audit-log.service';
import { BulkUploadSummaryLogService } from 'src/api/bulk-upload-audit/bulk-upload-summary-log/bulk-upload-summary-log.service';
import { CaseCreationPipelineService } from './case-creation-pipeline.service';

@Injectable()
export class CaseBulkUploadService {
  private readonly logger = new Logger(CaseBulkUploadService.name);

  constructor(
    private readonly caseBulkUploadProcessorService: CaseBulkUploadProcessorService,
    @InjectQueue('bulk-upload-case-queue')
    private readonly caseBulkUploadQueue: Queue,
    private readonly utils: CaseTemplateGenerationUtilsService,
    private readonly caseBulkUploadUtilsService: CaseBulkUploadUtilsService,
    private readonly bulkUploadAuditLogService: BulkUploadAuditLogService,
    private readonly bulkUploadSummaryLogService: BulkUploadSummaryLogService,
    private readonly caseCreationPipelineService: CaseCreationPipelineService,
  ) {}

  private async parseExcel(fileBuffer: Buffer): Promise<{
    parsedRows: any[];
    formMetaData: CaseFormMetaDto;
    remainingFormsMetaData: RemainingFormsDto[];
  }> {
    try {
      const workbook = XLSX.read(fileBuffer, { type: 'buffer' });
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];
      const metaSheet = workbook.Sheets['Meta'];
      const formMetaData = JSON.parse(metaSheet['B1']?.v);

      if (!formMetaData) {
        throw new NotFoundException('formMetaData not found in excel');
      }

      const remainingFormsMetaData = JSON.parse(metaSheet['B2']?.v);

      if (!remainingFormsMetaData) {
        throw new NotFoundException('formMetaData not found in excel');
      }

      const parsedRows = XLSX.utils.sheet_to_json(sheet, { defval: null });
      return { parsedRows, formMetaData, remainingFormsMetaData };
    } catch (error) {
      logError('Error parsing excel file', this.logger, error);
      throw error;
    }
  }

  async parseCaseBulkUpload(
    tenantConnection: DataSource,
    file: Express.Multer.File,
    user: MinimalUserDto,
  ) {
    try {
      const { parsedRows, formMetaData, remainingFormsMetaData } =
        await this.parseExcel(file.buffer);

      const processedRows: CaseBulkUploadRowDto[] =
        await this.caseBulkUploadProcessorService.preprocessCaseBulkRows(
          tenantConnection,
          parsedRows,
        );

      const tenantSchema = (
        tenantConnection.options as PostgresConnectionOptions
      ).schema;

      await this.caseBulkUploadQueue.add('bulk-upload-case-queue', {
        tenantSchema,
        processedRows,
        formMetaData,
        remainingFormsMetaData,
        user,
      });
    } catch (error) {
      logError('Error parsing excel rows', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to parse excel rows');
    }
  }

  async processBulkCasesPipeline(
    tenantConnection: DataSource,
    processedRows: CaseBulkUploadRowDto[],
    formMetaData: CaseFormMetaDto,
    remainingFormsMetaData: RemainingFormsDto[],
    user: MinimalUserDto,
  ) {
    const failedAuditLogs: ExcelRowAuditLogErrorDto[] = [];
    let auditSummaryId: Uuid | null = null;
    try {
      const [entityLevels, mappedForm] = await Promise.all([
        this.utils.getEntityLevels(tenantConnection),
        this.caseBulkUploadUtilsService.getMappedForm(
          tenantConnection,
          formMetaData.form_id as Uuid,
          true,
        ),
      ]);

      const allFormFields = mappedForm.pages.flatMap((p) => p.formFields);
      const formFieldMap = new Map<string, Uuid>();
      allFormFields.forEach((formField) => {
        formFieldMap.set(formField.name.trim().toLowerCase(), formField.id);
      });

      for (const [index, processedRow] of processedRows.entries()) {
        const rowErrors: string[] = [];
        const rowNumber = processedRow.rowNumber;
        try {
          const transFormedCaseUploadData =
            await this.caseBulkUploadProcessorService.transformCaseUploadRow(
              tenantConnection,
              entityLevels,
              formFieldMap,
              allFormFields,
              processedRow,
              rowErrors,
            );

          if (rowErrors.length > 0) {
            failedAuditLogs.push({
              entityType: BulkUploadEntityType.CASE,
              rowNumber: rowNumber,
              errorMessage: rowErrors.join(', '),
            });
            continue; // skip row
          }

          const createCaseRowData: CreateCaseDto =
            this.caseBulkUploadUtilsService.buildCaseDto(
              transFormedCaseUploadData.data!,
              formMetaData,
              remainingFormsMetaData,
            );

          try {
            await this.caseCreationPipelineService.initiateCaseCreation(
              tenantConnection,
              createCaseRowData,
              user,
              failedAuditLogs,
              rowNumber,
            );
          } catch (creationError) {
            logError(
              `[CaseBulkUpload] Case creation failed at row ${rowNumber}`,
              this.logger,
              creationError,
            );
            failedAuditLogs.push({
              entityType: BulkUploadEntityType.CASE,
              rowNumber: rowNumber,
              errorMessage:
                creationError.message || 'Unknown error during case creation',
            });
          }
        } catch (rowError) {
          logError(
            `Error creating case at row ${index + 1}`,
            this.logger,
            rowError,
          );
          failedAuditLogs.push({
            entityType: BulkUploadEntityType.CASE,
            rowNumber: rowNumber,
            // rowData: row,
            errorMessage: rowError.message || 'Unknown error',
          });
          continue;
        }
      }

      auditSummaryId = await this.bulkUploadSummaryLogService.createSummaryLog(
        tenantConnection,
        {
          entity_type: BulkUploadEntityType.CASE,
          total: processedRows.length,
          success: processedRows.length - failedAuditLogs.length,
          failed: failedAuditLogs.length,
        },
        user.id,
      );

      await this.bulkUploadSummaryLogService.updateStatusCount(
        tenantConnection,
        auditSummaryId,
        {
          success: processedRows.length - failedAuditLogs.length,
          failed: failedAuditLogs.length,
        },
      );

      if (failedAuditLogs.length > 0) {
        await this.bulkUploadAuditLogService.log(
          tenantConnection,
          failedAuditLogs,
          user,
          auditSummaryId,
        );
      }
    } catch (error) {
      logError('Error processing bulk case rows', this.logger, error);
      if (auditSummaryId) {
        await this.bulkUploadSummaryLogService.updateStatusCount(
          tenantConnection,
          auditSummaryId,
          {
            success: processedRows.length - failedAuditLogs.length,
            failed: failedAuditLogs.length,
          },
        );

        if (failedAuditLogs.length > 0) {
          await this.bulkUploadAuditLogService.log(
            tenantConnection,
            failedAuditLogs,
            user,
            auditSummaryId,
          );
        }
      }

      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to process bulk case rows');
    }
  }
}
