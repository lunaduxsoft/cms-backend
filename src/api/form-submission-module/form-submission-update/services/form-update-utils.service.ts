import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validateOrReject } from 'class-validator';
import { FormFieldValueDto } from 'src/api/form-submission-module/form-submission/dto/form-field-submission/form-field-value.dto';
import { FormFieldSubmissionEntity } from 'src/api/form-submission-module/form-submission/entities/form-field-submission.entity';
import { FormSubmissionEntity } from 'src/api/form-submission-module/form-submission/entities/form-submission.entity';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { EntityManager } from 'typeorm';
import { UpdateFormSubmissionDto } from '../dto/update-form-submission.dto';
import { Uuid } from 'src/common/types/common.type';
import { FormSubmissionAttachmentService } from 'src/api/form-submission-module/form-submission-utils/services/form-submission-attachments.service';
import { UpdateFormSubmissionMultipartDto } from '../dto/update-form-submission-multipart.dto';
import { UpdateFormFieldSubmissionDto } from 'src/api/form-submission-module/form-submission/dto/form-field-submission/update-form-field-submission.dto';

@Injectable()
export class FormUpdateUtilsService {
  private readonly logger = new Logger(FormUpdateUtilsService.name);

  constructor(
    private readonly formSubmissionAttachmentService: FormSubmissionAttachmentService,
  ) {}

  async validateFormUpdateData(
    body: UpdateFormSubmissionMultipartDto,
  ): Promise<UpdateFormSubmissionDto> {
    const formUpdateDtoObj = plainToInstance(UpdateFormSubmissionDto, {
      form_id: body.form_id,
      formFields: JSON.parse(body.formFields ?? '[]'),
    });
    await validateOrReject(formUpdateDtoObj);
    return formUpdateDtoObj;
  }

  async loadExistingSubmissions(
    queryRunnerManager: EntityManager,
    formSubmissionId: Uuid,
  ): Promise<{
    existingFormFieldSubmisionMap: Map<string, FormFieldSubmissionEntity>;
    submittedFormFields: FormSubmissionEntity;
  }> {
    const formSubmissionRepository =
      queryRunnerManager.getRepository(FormSubmissionEntity);

    const submittedFormFields = await formSubmissionRepository
      .createQueryBuilder('formSubmission')
      .leftJoinAndSelect(
        'formSubmission.form_field_submission',
        'form_field_submission',
      )
      .select([
        'formSubmission.id',
        'formSubmission.case_id',
        'form_field_submission.id',
        'form_field_submission.form_field_id',
      ])
      .where('formSubmission.id = :id', {
        id: formSubmissionId,
      })
      .getOne();

    const map = new Map<string, FormFieldSubmissionEntity>();

    submittedFormFields?.form_field_submission?.forEach((formFieldSubmission) =>
      map.set(formFieldSubmission.form_field_id, formFieldSubmission),
    );
    return {
      existingFormFieldSubmisionMap: map,
      submittedFormFields: submittedFormFields,
    };
  }

  buildUpdateAndInsertPayloads(
    formFields: UpdateFormFieldSubmissionDto[],
    validatedMap: Map<Uuid, FormFieldValueDto>,
    existingFormFieldSubmisionMap: Map<string, FormFieldSubmissionEntity>,
    formSubmissionId: Uuid,
    userId: Uuid,
  ): { updatePayload; insertPayload } {
    const updatePayload: any[] = [];
    const insertPayload: any[] = [];

    for (const formField of formFields) {
      const validated = validatedMap.get(formField.form_field_id);

      if (existingFormFieldSubmisionMap.has(formField.form_field_id)) {
        // Update existing field
        updatePayload.push({
          form_field_id: existingFormFieldSubmisionMap.get(
            formField.form_field_id,
          ).form_field_id,
          ...validated,
        });
      } else {
        // Insert new field
        insertPayload.push({
          form_submission_id: formSubmissionId,
          form_field_id: formField.form_field_id,
          submitted_by: userId,
          ...validated,
        });
      }
    }

    return { updatePayload, insertPayload };
  }

  async applyUpdates(
    queryRunnerManager: EntityManager,
    updatePayload: any[],
    attachments: Express.Multer.File[],
    updateFormSubmission: UpdateFormSubmissionDto,
    existingFormFieldSubmisionMap: Map<string, FormFieldSubmissionEntity>,
    submittedFormFields: FormSubmissionEntity,
    user: MinimalUserDto,
  ): Promise<void> {
    if (updatePayload.length === 0) return;

    const formFieldSubmissionRepository = queryRunnerManager.getRepository(
      FormFieldSubmissionEntity,
    );

    const updateResults = await Promise.all(
      updatePayload.map(({ form_field_id, ...restUpdatePayload }) => {
        return formFieldSubmissionRepository.update(
          {
            form_field_id: form_field_id,
            form_submission_id: submittedFormFields.id,
          },
          restUpdatePayload,
        );
      }),
    );

    if (updateResults.some((r) => r.affected === 0)) {
      throw new InternalServerErrorException('Failed to update form');
    }

    if (attachments?.length) {
      const updateFieldIdToSubmissionId: Record<string, string> = {};
      updateFormSubmission.formFields.forEach((formField) => {
        if (
          formField.filenames?.length &&
          existingFormFieldSubmisionMap.has(formField.form_field_id)
        ) {
          updateFieldIdToSubmissionId[formField.form_field_id] =
            existingFormFieldSubmisionMap.get(formField.form_field_id).id;
        }
      });

      if (Object.keys(updateFieldIdToSubmissionId).length) {
        await this.formSubmissionAttachmentService.processFormAttachments(
          updateFormSubmission.formFields,
          attachments,
          submittedFormFields.case_id,
          updateFieldIdToSubmissionId,
          queryRunnerManager,
          user.id,
        );
      }
    }
  }

  async applyInserts(
    queryRunnerManager: EntityManager,
    insertPayload: any[],
    attachments: Express.Multer.File[],
    updateFormSubmission: UpdateFormSubmissionDto,
    submittedFormFields: FormSubmissionEntity,
    user: MinimalUserDto,
  ): Promise<void> {
    if (insertPayload.length === 0) return;

    const formFieldSubmissionRepository = queryRunnerManager.getRepository(
      FormFieldSubmissionEntity,
    );

    const formFieldSubmissionResult =
      await formFieldSubmissionRepository.insert(insertPayload);

    if (attachments?.length) {
      const fieldIdToSubmissionId: Record<string, string> = {};
      formFieldSubmissionResult.identifiers.forEach((idObj, idx) => {
        const fieldId = insertPayload[idx].form_field_id;
        const hasFiles = updateFormSubmission.formFields.some(
          (f) => f.form_field_id === fieldId && f.filenames?.length,
        );

        if (hasFiles) {
          fieldIdToSubmissionId[fieldId] = idObj.id;
        }
      });

      if (Object.keys(fieldIdToSubmissionId).length) {
        await this.formSubmissionAttachmentService.processFormAttachments(
          updateFormSubmission.formFields,
          attachments,
          submittedFormFields.case_id,
          fieldIdToSubmissionId,
          queryRunnerManager,
          user.id,
        );
      }
    }
  }
}
