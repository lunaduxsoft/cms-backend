import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { FormFieldEntity } from 'src/api/forms-and-fields/form-field/entites/form-field.entity';
import { FormSubmissionUtilService } from 'src/api/form-submission-module/form-submission-utils/services/form-submission-util.service';
import { FormFieldValueDto } from 'src/api/form-submission-module/form-submission/dto/form-field-submission/form-field-value.dto';
import { FormSubmissionValidator } from 'src/api/form-utils/validators/form-field.validator';
import { FormEntity } from 'src/api/forms-and-fields/form/entities/form.entity';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { EntityManager } from 'typeorm';
import { UpdateFormSubmissionDto } from '../dto/update-form-submission.dto';
import { Uuid } from 'src/common/types/common.type';
import { UpdateFormFieldSubmissionDto } from 'src/api/form-submission-module/form-submission/dto/form-field-submission/update-form-field-submission.dto';

@Injectable()
export class FormUpdateValidationService {
  private readonly logger = new Logger(FormUpdateValidationService.name);

  private validator: FormSubmissionValidator = new FormSubmissionValidator();

  constructor(
    private readonly formSubmissionUtilService: FormSubmissionUtilService,
  ) {}

  async validateFormFieldsInput(
    queryRunnerManager: EntityManager,
    updateFormSubmission: UpdateFormSubmissionDto,
    isQuickAdd: boolean,
  ): Promise<Map<Uuid, FormFieldValueDto>> {
    const formFieldRepository =
      queryRunnerManager.getRepository(FormFieldEntity);

    if (isQuickAdd) {
      const submittedFieldIds = updateFormSubmission.formFields.map(
        (f) => f.form_field_id,
      );

      const formFields = await formFieldRepository
        .createQueryBuilder('formFields')
        .leftJoinAndSelect('formFields.field', 'field')
        .leftJoinAndSelect(
          'field.options',
          'options',
          'options.is_active = :isActive',
          { isActive: true },
        )
        .select([
          'formFields.id',
          'formFields.name',
          'formFields.validation_rules',
          'field.type',
          'options.id',
          'options.name',
        ])
        .where('formFields.id IN (:...submittedFieldIds)', {
          submittedFieldIds,
        })
        .getMany();

      return await this.formSubmissionUtilService.validateFormFieldsSubmission(
        formFields,
        updateFormSubmission.formFields,
      );
    } else {
      const caseForm =
        await this.formSubmissionUtilService.loadFormForValidation(
          queryRunnerManager,
          updateFormSubmission.form_id,
        );

      return await this.validateUpdateFormSubmission(
        caseForm,
        updateFormSubmission.formFields,
      );
    }
  }

  async validateUpdateFormSubmission(
    caseForm: FormEntity,
    submittedFields: UpdateFormFieldSubmissionDto[],
  ): Promise<Map<Uuid, FormFieldValueDto>> {
    try {
      const submittedMap = new Map(
        submittedFields.map((f) => [
          f.form_field_id,
          {
            rawValue: f.rawValue,
            filenames: f.filenames,
          } as FormFieldValueDto,
        ]),
      );

      const validatedMap = new Map<Uuid, FormFieldValueDto>();

      for (const page of caseForm.pages ?? []) {
        for (const formField of page.formFields ?? []) {
          if (!formField.field) continue;
          const inputValue = submittedMap.get(formField.id);
          if (!inputValue) continue;

          if (
            formField.validation_rules?.mandatory &&
            this.isExplicitlyEmpty(inputValue)
          ) {
            throw new BadRequestException(
              `Field "${formField.name}" is mandatory and cannot be empty.`,
            );
          }

          const validated = this.validator.validateFormFieldValue(
            formField,
            inputValue,
          );
          validatedMap.set(formField.id, validated);
        }
      }

      return validatedMap;
    } catch (error) {
      logError('Form Field Validation Error', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Form Field Validation Error');
    }
  }

  private isExplicitlyEmpty(input: {
    rawValue?: unknown;
    filenames?: unknown;
  }): boolean {
    if (input.rawValue && !input.filenames) {
      return (
        input.rawValue === null ||
        input.rawValue === undefined ||
        (typeof input.rawValue === 'string' && input.rawValue.trim() === '') ||
        (Array.isArray(input.rawValue) && input.rawValue.length === 0)
      );
    }

    if (input.filenames) {
      return (
        input.filenames === null ||
        input.filenames === undefined ||
        !Array.isArray(input.filenames) ||
        input.filenames.length === 0
      );
    }

    return false;
  }
}
