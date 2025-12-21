import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { Uuid } from 'src/common/types/common.type';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { BulkUploadEntityType } from 'src/constants/enums/system.enums';
import { CaseFormBulkUploadDto } from '../dto/case-form-submission-upload.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { CaseFormSubmissionRowDto } from '../dto/case-form-submission-row.dto';
import { ExcelRowAuditLogErrorDto } from 'src/common/dto/validated-excel-result.dto';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { BulkUploadAuditLogService } from 'src/api/bulk-upload-audit/bulk-upload-audit-log/bulk-upload-audit-log.service';
import { BulkUploadSummaryLogService } from 'src/api/bulk-upload-audit/bulk-upload-summary-log/bulk-upload-summary-log.service';
import { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';
import { FormEntity } from 'src/api/forms-and-fields/form/entities/form.entity';
import { ModuleType } from 'src/constants/enums/form-fields.enum';
import { FormSubmissionRolloverService } from 'src/api/form-submission-module/form-submission-roll-over/services/form-submission-rollover.service';
import { FormSubmissionUtilService } from 'src/api/form-submission-module/form-submission-utils/services/form-submission-util.service';
import { CreateFormFieldSubmissionDto } from 'src/api/form-submission-module/form-submission/dto/form-field-submission/create-form-field-submission.dto';
import { FormFieldSubmissionEntity } from 'src/api/form-submission-module/form-submission/entities/form-field-submission.entity';
import { FormSubmissionEntity } from 'src/api/form-submission-module/form-submission/entities/form-submission.entity';
import { FormFetcherService } from 'src/api/form-submission-module/form-submission/services/fetcher service/form-fetcher.service';
import { ExcelFormFieldsMappingService } from './utils/excel-form-fields-mapping.service';

@Injectable()
export class CaseFormSubmissionUploadService {
  private readonly logger = new Logger(CaseFormSubmissionUploadService.name);

  constructor(
    private readonly formFetcherService: FormFetcherService,
    @InjectQueue('bulk-upload-form-submission')
    private readonly formSubmisisonUploadQueue: Queue,
    private readonly bulkUploadAuditLogService: BulkUploadAuditLogService,
    private readonly bulkUploadSummaryLogService: BulkUploadSummaryLogService,
    private readonly formSubmissionUtilService: FormSubmissionUtilService,
    private readonly formFieldSubmissionRolloverService: FormSubmissionRolloverService,
    private readonly excelFormFieldsMappingService: ExcelFormFieldsMappingService,
  ) {}

  async enqueueCaseFormBulkUpload(
    tenantConnection: DataSource,
    validRows: CaseFormSubmissionRowDto[],
    invalidRows: ExcelRowAuditLogErrorDto[],
    body: CaseFormBulkUploadDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const auditSummaryId =
        await this.bulkUploadSummaryLogService.createSummaryLog(
          tenantConnection,
          {
            entity_type: BulkUploadEntityType.FORM_SUBMISSION,
            total: validRows.length + invalidRows.length,
            case_form_mapping_id: body.case_form_mapping_id,
          },
          user.id,
        );

      if (invalidRows.length) {
        await this.bulkUploadAuditLogService.log(
          tenantConnection,
          invalidRows,
          user,
          auditSummaryId,
        );
      }

      if (validRows.length === 0) {
        throw new BadRequestException('No Valid Rows. Please check logs.');
      }

      const tenantSchema = (
        tenantConnection.options as PostgresConnectionOptions
      ).schema;

      await this.formSubmisisonUploadQueue.add('bulk-upload-form-submission', {
        tenantSchema,
        rows: validRows,
        body,
        user,
        auditSummaryId,
      });

      return {
        message: 'Bulk upload initiated.',
        data: {
          'Total Rows': validRows.length + invalidRows.length,
          'Valid Rows': validRows.length,
          'Invalid Rows': invalidRows.length,
        },
      };
    } catch (error) {
      logError('Failed to queue bulk form upload.', this.logger, error);

      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to queue form upload. Please try again later.',
          );
    }
  }

  async processBulkFormSubmissionRows(
    tenantConnection: DataSource,
    rows: CaseFormSubmissionRowDto[],
    body: CaseFormBulkUploadDto,
    user: MinimalUserDto,
    auditSummaryId: Uuid,
  ): Promise<void> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();

    const failedAuditLogs: ExcelRowAuditLogErrorDto[] = [];

    try {
      const caseForm = await this.formFetcherService.loadCaseFormForValidation(
        queryRunner.manager,
        body.case_form_mapping_id,
      );

      const allFormFields = caseForm.form.pages.flatMap((p) => p.formFields);
      const formFieldMap = new Map<string, Uuid>();
      allFormFields.forEach((formField) => {
        formFieldMap.set(formField.name.trim().toLowerCase(), formField.id);
      });
      for (const processedRow of rows) {
        const rowErrors: string[] = [];

        const mappedFormFields =
          await this.excelFormFieldsMappingService.mapExcelFormFields({
            formFieldMap,
            allFormFields,
            rowFormFields: processedRow.formFields,
            rowErrors,
          });

        if (rowErrors.length > 0) {
          failedAuditLogs.push({
            entityType: BulkUploadEntityType.FORM_SUBMISSION,
            rowNumber: processedRow.rowNumber,
            errorMessage: rowErrors.join(', '),
          });
          continue; // skip row
        }

        try {
          await queryRunner.startTransaction();

          await this.processSingleFormSubmission(
            queryRunner.manager,
            body.case_id,
            body.case_form_mapping_id,
            caseForm.form,
            mappedFormFields,
            user,
          );

          await queryRunner.commitTransaction();
        } catch (rowError) {
          await queryRunner.rollbackTransaction();
          logError(
            'Error bulk uploading form submission row',
            this.logger,
            rowError,
          );
          failedAuditLogs.push({
            entityType: BulkUploadEntityType.FORM_SUBMISSION,
            rowNumber: processedRow.rowNumber,
            // rowData: row,
            errorMessage: rowError.message || 'Unknown error',
          });
          continue;
        }
      }

      await this.bulkUploadSummaryLogService.updateStatusCount(
        tenantConnection,
        auditSummaryId,
        {
          success: rows.length - failedAuditLogs.length,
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
      logError('Error bulk uploading form submission', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Bulk form submission failed.');
    } finally {
      await queryRunner.release();
    }
  }

  private async processSingleFormSubmission(
    queryRunnerManager: EntityManager,
    caseId: Uuid,
    caseFormMappingId: Uuid,
    caseForm: FormEntity,
    mappedFields: CreateFormFieldSubmissionDto[],
    user: MinimalUserDto,
  ): Promise<Uuid> {
    const validatedMap =
      await this.formSubmissionUtilService.validateFormSubmission(
        caseForm,
        mappedFields,
      );

    const formSubmissionRepository =
      queryRunnerManager.getRepository(FormSubmissionEntity);
    const formFieldSubmissionRepository = queryRunnerManager.getRepository(
      FormFieldSubmissionEntity,
    );

    const formSubmissionResult = await formSubmissionRepository.insert({
      case_id: caseId,
      module_type: ModuleType.CASE,
      form_id: caseForm.id,
      case_form_mapping_id: caseFormMappingId,
      submitted_by: user.id,
    });

    const formSubmissionId = formSubmissionResult.identifiers[0].id;

    const insertPayloads = [];
    for (const formField of mappedFields) {
      const validated = validatedMap.get(formField.form_field_id);
      insertPayloads.push({
        form_submission_id: formSubmissionId,
        form_field_id: formField.form_field_id,
        submitted_by: user.id,
        ...validated,
      });
    }
    await formFieldSubmissionRepository.insert(insertPayloads);

    await this.formFieldSubmissionRolloverService.applyRollOverValuesFromSubmittedFormFields(
      {
        queryRunnerManager,
        caseId,
        moduleType: ModuleType.CASE,
        sourceFormSubmissionId: formSubmissionId,
        submittedFormFields: mappedFields,
        createdById: user.id,
      },
    );

    return formSubmissionId;
  }
}
