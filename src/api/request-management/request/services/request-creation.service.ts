import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { CreateRequestMultipartDto } from '../dto/create-request-multipart.dto';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { CreateRequestDto } from '../dto/create-request.dto';
import { plainToInstance } from 'class-transformer';
import { validateOrReject, ValidationError } from 'class-validator';
import { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { Uuid } from 'src/common/types/common.type';
import { ApprovalWorkflowResolverService } from '../../request-approval-workflow-manager/services/approval-workflow-resolver.service';
import { RequestEntity } from '../entities/request.entity';
import { FormSubmissionEntity } from 'src/api/form-submission-module/form-submission/entities/form-submission.entity';
import { FormFieldSubmissionEntity } from 'src/api/form-submission-module/form-submission/entities/form-field-submission.entity';
import { CreateRequestFormSubmissionDto } from '../dto/create-request-form-submission.dto';
import { FormSubmissionAttachmentService } from 'src/api/form-submission-module/form-submission-utils/services/form-submission-attachments.service';
import { ModuleType } from 'src/constants/enums/form-fields.enum';
import { FormSubmissionUtilService } from 'src/api/form-submission-module/form-submission-utils/services/form-submission-util.service';
import { ApprovalWorkflowManagerService } from '../../request-approval-workflow-manager/services/approval-workflow-manager.service';
import { RequestAuditTrailService } from '../../request-audit-trail/request-audit-trail.service';
import {
  ActionCategory,
  ActionType,
} from 'src/constants/enums/audit-trail.enums';
import { extractValidationMessages } from 'src/utils/helper-functions/extract-validation-message.util';

@Injectable()
export class RequestCreationService {
  private readonly logger = new Logger(RequestCreationService.name);

  constructor(
    private readonly approvalWorkflowResolverService: ApprovalWorkflowResolverService,
    private readonly formSubmissionUtilService: FormSubmissionUtilService,
    private readonly formSubmissionAttachmentService: FormSubmissionAttachmentService,
    private readonly approvalWorkflowManagerService: ApprovalWorkflowManagerService,
    private readonly requestAuditTrailService: RequestAuditTrailService,
  ) {}

  async createRequest(
    tenantConnection: DataSource,
    createRequestBody: CreateRequestMultipartDto,
    attachments: Express.Multer.File[] = [],
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const createRequestData = plainToInstance(CreateRequestDto, {
        form_type_id: createRequestBody.form_type_id,
        formData: JSON.parse(createRequestBody.formData),
        reference_id: createRequestBody.reference_id,
      });

      await validateOrReject(createRequestData);

      const matchedWorkflow =
        await this.approvalWorkflowResolverService.resolveApprovalWorkflowMatching(
          queryRunner.manager,
          createRequestData,
        );

      if (!matchedWorkflow) {
        throw new BadRequestException(
          'No workflow matched for the given request input',
        );
      }

      const { formData, ...restRequestData } = createRequestData;

      const tenantSchema = (
        tenantConnection.options as PostgresConnectionOptions
      ).schema;

      const requestId: Uuid = await this.createRequestRecord(
        queryRunner.manager,
        tenantSchema,
        restRequestData,
        user.id,
      );

      await this.createRequestFormSubmission(
        queryRunner.manager,
        requestId,
        formData,
        attachments,
        user.id,
      );

      await this.approvalWorkflowManagerService.createApprovalWorkflowSnapshot(
        queryRunner.manager,
        requestId,
        matchedWorkflow.id,
      );

      await this.requestAuditTrailService.createRequestLog(
        queryRunner.manager,
        requestId,
        user.id,
        ActionCategory.REQUEST,
        ActionType.REQUEST_CREATED,
      );

      await queryRunner.commitTransaction();

      return {
        message: 'Request created successfully',
        data: { requestId: requestId },
      };
    } catch (error) {
      logError('Error creating request ', this.logger, error);

      await queryRunner.rollbackTransaction();

      if (Array.isArray(error) && error[0] instanceof ValidationError) {
        const messages = extractValidationMessages(error);
        throw new BadRequestException(
          `Validation failed: ${messages.join('; ')}`,
        );
      }

      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to create request');
    } finally {
      await queryRunner.release();
    }
  }

  private async createRequestRecord(
    queryRunnerManager: EntityManager,
    tenantSchema: string,
    requestData: Partial<RequestEntity>,
    userId: Uuid,
  ): Promise<Uuid> {
    const requestIdResult = await queryRunnerManager.query(
      `SELECT nextval('${tenantSchema}.request_id_sequence')`,
    );

    const nextRequestId = requestIdResult[0].nextval;
    const formattedRequestId = `RM-${nextRequestId}`;

    const result = await queryRunnerManager
      .getRepository(RequestEntity)
      .insert({
        ...requestData,
        request_id: formattedRequestId,
        created: { id: userId },
      });

    return result.identifiers[0].id;
  }

  private async createRequestFormSubmission(
    queryRunnerManager: EntityManager,
    requestId: Uuid,
    formData: CreateRequestFormSubmissionDto,
    attachments: Express.Multer.File[] = [],
    userId: Uuid,
  ) {
    try {
      const formSubmissionRepository =
        queryRunnerManager.getRepository(FormSubmissionEntity);
      const formFieldSubmissionRepository = queryRunnerManager.getRepository(
        FormFieldSubmissionEntity,
      );

      const form = await this.formSubmissionUtilService.loadFormForValidation(
        queryRunnerManager,
        formData.form_id,
      );

      const validatedMap =
        await this.formSubmissionUtilService.validateFormSubmission(
          form,
          formData.formFields,
        );

      const formSubmissionResult = await formSubmissionRepository.insert({
        module_type: ModuleType.REQUEST,
        request_id: requestId,
        form_id: formData.form_id,
        submitted_by: userId,
      });
      const formSubmissionId = formSubmissionResult.identifiers[0].id;

      const insertPayload = formData.formFields.map((field) => ({
        form_submission_id: formSubmissionId,
        form_field_id: field.form_field_id,
        submitted_by: userId,
        ...validatedMap.get(field.form_field_id),
      }));

      const formFieldSubmissionResult =
        await formFieldSubmissionRepository.insert(insertPayload);

      //   await this.formSubmissionRolloverService.applyRollOverValuesFromSubmittedFormFields(
      //     {
      //       queryRunnerManager: queryRunnerManager,
      //       caseId: null,
      //       moduleType: ModuleType.NOTICE,
      //       sourceFormSubmissionId: formSubmissionId,
      //       submittedFormFields: formData.formFields,
      //       createdById: user.id,
      //     },
      //   );

      if (attachments?.length) {
        const fieldIdToSubmissionId: Record<string, string> = {};
        formFieldSubmissionResult.identifiers.forEach((idObj, idx) => {
          fieldIdToSubmissionId[insertPayload[idx].form_field_id] = idObj.id;
        });

        await this.formSubmissionAttachmentService.processFormAttachments(
          formData.formFields,
          attachments,
          requestId,
          fieldIdToSubmissionId,
          queryRunnerManager,
          userId,
        );
      }
    } catch (error) {
      logError(
        'Error submitting Request Creation Form Submission',
        this.logger,
        error,
      );
      throw error instanceof BadRequestException
        ? error
        : new InternalServerErrorException(
            'Failed to create Request Form Submission',
          );
    }
  }
}
