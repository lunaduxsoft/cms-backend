import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { CaseAuditTrailService } from 'src/api/case-management/case-audit-trail/case-audit-trail.service';
import { CaseCreationUtilsService } from 'src/api/case-management/case-creation-utils/case-creation-utils.service';
import { CaseWorkflowInitiationService } from 'src/api/case-management/case-workflow-manager/services/case-workflow-initiation.service';
import { CaseWorkflowManagerService } from 'src/api/case-management/case-workflow-manager/services/case-workflow-manager.service';
import { CreateCaseDto } from 'src/api/case-management/case/dto/create-case.dto';
import { CaseCreatedEvent } from 'src/api/case-management/case/events/case-created.event';
import { FormSubmissionWriteService } from 'src/api/form-submission-module/form-submission/services/form-submission/form-submission-write.service';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { ExcelRowAuditLogErrorDto } from 'src/common/dto/validated-excel-result.dto';
import { Uuid } from 'src/common/types/common.type';
import {
  ActionCategory,
  ActionType,
} from 'src/constants/enums/audit-trail.enums';
import { BulkUploadEntityType } from 'src/constants/enums/system.enums';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { DataSource } from 'typeorm';
import { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';

@Injectable()
export class CaseCreationPipelineService {
  private readonly logger = new Logger(CaseCreationPipelineService.name);

  constructor(
    private readonly caseCreationUtilsService: CaseCreationUtilsService,
    private readonly caseWorkflowManagerService: CaseWorkflowManagerService,
    private readonly formSubmissionWriteService: FormSubmissionWriteService,
    private readonly caseAuditTrailService: CaseAuditTrailService,
    private readonly caseWorkflowInitiationService: CaseWorkflowInitiationService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async initiateCaseCreation(
    tenantConnection: DataSource,
    createCaseData: CreateCaseDto,
    user: MinimalUserDto,
    failedAuditLogs: ExcelRowAuditLogErrorDto[],
    rowNumber: number,
  ): Promise<void> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    let caseId: Uuid;

    try {
      const matchedWorkflow =
        await this.caseWorkflowManagerService.resolveWorkflowMatching(
          queryRunner.manager,
          createCaseData,
        );

      if (!matchedWorkflow) {
        throw new BadRequestException(
          'No workflow matched for the given case input',
        );
      }

      const { entity_hierarchy, form_data, remaining_forms, ...restCaseData } =
        createCaseData;

      const tenantSchema = (
        tenantConnection.options as PostgresConnectionOptions
      ).schema;

      caseId = await this.caseCreationUtilsService.createCaseRecord(
        queryRunner.manager,
        tenantSchema,
        restCaseData,
        user.id,
      );

      await this.caseCreationUtilsService.createEntityHierarchyMappings(
        queryRunner.manager,
        caseId,
        entity_hierarchy,
      );

      const { caseFormMappingId } =
        await this.caseCreationUtilsService.insertFormMappings(
          queryRunner.manager,
          caseId,
          form_data,
          remaining_forms,
        );

      await this.formSubmissionWriteService.submitFormForCaseCreation(
        queryRunner.manager,
        caseId,
        form_data.form_id,
        caseFormMappingId,
        restCaseData.is_quick_add,
        form_data.formFields,
        [],
        user.id,
      );

      await this.caseWorkflowManagerService.createWorkflowSnapshot(
        queryRunner.manager,
        caseId,
        matchedWorkflow.id,
        user.id,
      );

      await this.caseWorkflowInitiationService.activateInitialWorkflowStep(
        queryRunner.manager,
        caseId,
      );

      await this.caseAuditTrailService.createCaseLog(
        queryRunner.manager,
        caseId,
        user.id,
        ActionCategory.CASE,
        ActionType.CASE_CREATED,
      );
      await queryRunner.commitTransaction();
    } catch (rowError) {
      failedAuditLogs.push({
        entityType: BulkUploadEntityType.CASE,
        rowNumber: rowNumber,
        // rowData: row,
        errorMessage: rowError.message || 'Unknown error',
      });
      logError('Error creating case ', this.logger, rowError);
      await queryRunner.rollbackTransaction();
      return;
    } finally {
      await queryRunner.release();
    }
    await this.eventEmitter.emitAsync(
      'case.created',
      new CaseCreatedEvent(tenantConnection, caseId, createCaseData),
    );
  }
}
