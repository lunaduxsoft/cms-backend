import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validateOrReject, ValidationError } from 'class-validator';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { ModuleType } from 'src/constants/enums/form-fields.enum';
import { TaskStatus } from 'src/constants/enums/system.enums';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { DataSource } from 'typeorm';
import { SubmitTaskMultipartDto } from '../dto/submit-task-mulitpart.dto';
import { SubmitTaskDto } from '../dto/submit-task.dto';
import { TasksEntity } from '../entities/tasks.entity';
import { extractValidationMessages } from 'src/utils/helper-functions/extract-validation-message.util';
import { FormFieldSubmissionEntity } from 'src/api/form-submission-module/form-submission/entities/form-field-submission.entity';
import { FormSubmissionRolloverService } from 'src/api/form-submission-module/form-submission-roll-over/services/form-submission-rollover.service';
import { FormSubmissionUtilService } from 'src/api/form-submission-module/form-submission-utils/services/form-submission-util.service';
import { FormSubmissionAttachmentService } from 'src/api/form-submission-module/form-submission-utils/services/form-submission-attachments.service';
import { FormSubmissionEntity } from 'src/api/form-submission-module/form-submission/entities/form-submission.entity';

@Injectable()
export class TasksSubmissionService {
  private readonly logger = new Logger(TasksSubmissionService.name);

  constructor(
    private readonly formSubmissionUtilService: FormSubmissionUtilService,
    private readonly formSubmissionRolloverService: FormSubmissionRolloverService,
    private readonly formSubmissionAttachmentService: FormSubmissionAttachmentService,
  ) {}

  async submitTask(
    tenantConnection: DataSource,
    submitTaskBody: SubmitTaskMultipartDto,
    attachments: Express.Multer.File[] = [],
    user: MinimalUserDto,
  ) {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const submitTask: SubmitTaskDto = plainToInstance(SubmitTaskDto, {
        task_id: submitTaskBody.task_id,
        case_id: submitTaskBody.case_id,
        form_id: submitTaskBody.form_id,
        formFields: JSON.parse(submitTaskBody.formFields),
      });

      await validateOrReject(submitTask);

      const formSubmissionRepository =
        queryRunner.manager.getRepository(FormSubmissionEntity);
      const formFieldSubmissionRepository = queryRunner.manager.getRepository(
        FormFieldSubmissionEntity,
      );
      const tasksRepository = queryRunner.manager.getRepository(TasksEntity);

      const noticeForm =
        await this.formSubmissionUtilService.loadFormForValidation(
          queryRunner.manager,
          submitTask.form_id,
        );

      const validatedMap =
        await this.formSubmissionUtilService.validateFormSubmission(
          noticeForm,
          submitTask.formFields,
        );

      //   const noticeResult = await noticeMappingRepository.insert({
      //     case_id: submitTask.case_id ?? null,
      //     form_id: submitTask.form_id,
      //     created: { id: user.id },
      //   });

      //   const noticeMappingId = noticeResult.identifiers[0].id;

      const taskResult = await tasksRepository.update(submitTask.task_id, {
        status: TaskStatus.IN_PROGRESS,
      });

      if (taskResult.affected === 0) {
        throw new NotFoundException('Task does not exist');
      }
      const formSubmissionResult = await formSubmissionRepository.insert({
        module_type: ModuleType.NOTICE,
        case_id: submitTask.case_id ?? null,
        form_id: submitTask.form_id,
        task_submission_id: submitTask.task_id,
        submitted_by: user.id,
      });
      const formSubmissionId = formSubmissionResult.identifiers[0].id;

      const insertPayload = submitTask.formFields.map((field) => ({
        form_submission_id: formSubmissionId,
        form_field_id: field.form_field_id,
        submitted_by: user.id,
        ...validatedMap.get(field.form_field_id),
      }));

      const formFieldSubmissionResult =
        await formFieldSubmissionRepository.insert(insertPayload);

      await this.formSubmissionRolloverService.applyRollOverValuesFromSubmittedFormFields(
        {
          queryRunnerManager: queryRunner.manager,
          caseId: submitTask.case_id ?? null,
          moduleType: ModuleType.TASK_LIST,
          sourceFormSubmissionId: formSubmissionId,
          submittedFormFields: submitTask.formFields,
          createdById: user.id,
        },
      );

      if (attachments?.length) {
        const fieldIdToSubmissionId: Record<string, string> = {};
        formFieldSubmissionResult.identifiers.forEach((idObj, idx) => {
          fieldIdToSubmissionId[insertPayload[idx].form_field_id] = idObj.id;
        });

        await this.formSubmissionAttachmentService.processFormAttachments(
          submitTask.formFields,
          attachments,
          submitTask.case_id,
          fieldIdToSubmissionId,
          queryRunner.manager,
          user.id,
        );
      }

      await queryRunner.commitTransaction();
      return {
        message: 'Task submitted successfully',
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError('Error submitting Task', this.logger, error);

      if (Array.isArray(error) && error[0] instanceof ValidationError) {
        const messages = extractValidationMessages(error);
        throw new BadRequestException(
          `Validation failed: ${messages.join('; ')}`,
        );
      }

      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to submit Task');
    } finally {
      await queryRunner.release();
    }
  }
}
