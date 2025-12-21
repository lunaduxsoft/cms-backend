import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { CaseAuditTrailService } from 'src/api/case-management/case-audit-trail/case-audit-trail.service';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import {
  ActionCategory,
  ActionType,
} from 'src/constants/enums/audit-trail.enums';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { DataSource } from 'typeorm';
import { CreateCaseDto } from '../dto/create-case.dto';
import { Uuid } from 'src/common/types/common.type';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { CaseCreatedEvent } from '../events/case-created.event';
import { plainToInstance } from 'class-transformer';
import { validateOrReject, ValidationError } from 'class-validator';
import { CreateCaseMultipartDto } from '../dto/create-case-multipart.dto';
import { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';
import { CaseWorkflowInitiationService } from '../../case-workflow-manager/services/case-workflow-initiation.service';
import { CaseWorkflowManagerService } from '../../case-workflow-manager/services/case-workflow-manager.service';
import { CaseCreationUtilsService } from '../../case-creation-utils/case-creation-utils.service';
import { extractValidationMessages } from 'src/utils/helper-functions/extract-validation-message.util';
import { FormSubmissionWriteService } from 'src/api/form-submission-module/form-submission/services/form-submission/form-submission-write.service';

@Injectable()
export class CaseCreationService {
  private readonly logger = new Logger(CaseCreationService.name);

  constructor(
    private readonly caseCreationUtilsService: CaseCreationUtilsService,
    private readonly caseWorkflowManagerService: CaseWorkflowManagerService,
    private readonly formSubmissionWriteService: FormSubmissionWriteService,
    private readonly caseAuditTrailService: CaseAuditTrailService,
    private readonly caseWorkflowInitiationService: CaseWorkflowInitiationService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async createCase(
    tenantConnection: DataSource,
    createCaseBody: CreateCaseMultipartDto,
    attachments: Express.Multer.File[] = [],
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    let caseId: Uuid;
    let createCaseData: CreateCaseDto;
    try {
      createCaseData = plainToInstance(CreateCaseDto, {
        entity_hierarchy: JSON.parse(createCaseBody.entity_hierarchy ?? '[]'),
        product_type_id: createCaseBody.product_type_id,
        is_quick_add: createCaseBody.is_quick_add,
        form_data: JSON.parse(createCaseBody.form_data ?? '[]'),
        remaining_forms: JSON.parse(createCaseBody.remaining_forms ?? '[]'),
        reference_id: createCaseBody.reference_id,
      });

      await validateOrReject(createCaseData);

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
        attachments,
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
    } catch (error) {
      logError('Error creating case ', this.logger, error);

      await queryRunner.rollbackTransaction();

      if (Array.isArray(error) && error[0] instanceof ValidationError) {
        const messages = extractValidationMessages(error);
        throw new BadRequestException(
          `Validation failed: ${messages.join('; ')}`,
        );
      }
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to create case');
    } finally {
      await queryRunner.release();
    }

    await this.eventEmitter.emitAsync(
      'case.created',
      new CaseCreatedEvent(tenantConnection, caseId, createCaseData),
    );

    return {
      message: 'Case created successfully',
      data: { case_id: caseId },
    };
  }
}
