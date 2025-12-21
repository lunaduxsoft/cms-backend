import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { Uuid } from 'src/common/types/common.type';
import { FormEntity } from 'src/api/forms-and-fields/form/entities/form.entity';
import { FormSubmissionValidator } from 'src/api/form-utils/validators/form-field.validator';
import { FormFieldEntity } from 'src/api/forms-and-fields/form-field/entites/form-field.entity';
import { CreateFormFieldSubmissionDto } from 'src/api/form-submission-module/form-submission/dto/form-field-submission/create-form-field-submission.dto';
import { FormFieldValueDto } from 'src/api/form-submission-module/form-submission/dto/form-field-submission/form-field-value.dto';
import { UpdateFormFieldSubmissionDto } from 'src/api/form-submission-module/form-submission/dto/form-field-submission/update-form-field-submission.dto';

@Injectable()
export class FormSubmissionUtilService {
  private readonly logger = new Logger(FormSubmissionUtilService.name);
  private validator: FormSubmissionValidator = new FormSubmissionValidator();

  async validateFormSubmission(
    form: FormEntity,
    submittedFields: CreateFormFieldSubmissionDto[],
  ): Promise<Map<Uuid, FormFieldValueDto>> {
    const submittedMap = new Map(
      submittedFields.map((f) => [
        f.form_field_id,
        {
          rawValue: f.rawValue,
          filenames: f.filenames,
        },
      ]),
    );

    const validatedMap = new Map<Uuid, FormFieldValueDto>();
    try {
      for (const page of form.pages) {
        for (const formField of page.formFields ?? []) {
          if (formField.field) {
            const inputValue = submittedMap.get(formField.id);
            const validated = this.validator.validateFormFieldValue(
              formField,
              inputValue,
            );
            validatedMap.set(formField.id, validated);
          }
        }
      }
      return validatedMap;
    } catch (error) {
      logError('Form Field Validation Error : ', this.logger, error);
      throw error;
    }
  }

  async validateFormFieldsSubmission(
    formFields: FormFieldEntity[],
    submittedFields: UpdateFormFieldSubmissionDto[],
  ): Promise<Map<Uuid, FormFieldValueDto>> {
    const submittedMap = new Map(
      submittedFields.map((f) => [
        f.form_field_id,
        {
          rawValue: f.rawValue,
          filenames: f.filenames,
        },
      ]),
    );
    const validatedMap = new Map<Uuid, FormFieldValueDto>();

    try {
      for (const formField of formFields) {
        if (formField.field) {
          const inputValue = submittedMap.get(formField.id);

          const validated = this.validator.validateFormFieldValue(
            formField,
            inputValue,
          );
          validatedMap.set(formField.id, validated);
        }
      }
      return validatedMap;
    } catch (error) {
      logError('Quick Add Form Field Validation Error', this.logger, error);
      throw error;
    }
  }

  async loadFormForValidation(
    queryRunnerManager: EntityManager,
    formId: Uuid,
  ): Promise<FormEntity> {
    try {
      const formRepository = queryRunnerManager.getRepository(FormEntity);

      const form = await formRepository
        .createQueryBuilder('form')
        .leftJoinAndSelect('form.pages', 'pages')
        .leftJoinAndSelect('pages.formFields', 'formFields')
        .leftJoinAndSelect('formFields.field', 'field')
        .leftJoinAndSelect(
          'field.options',
          'options',
          'options.is_active = :isActive',
          { isActive: true },
        )
        .where('form.id = :id', { id: formId })
        .select([
          'form.id',
          'pages.id',
          'formFields.id',
          'formFields.name',
          'formFields.default_value',
          'formFields.validation_rules',
          'field.type',
          'options.id',
          'options.name',
        ])
        .getOne();

      if (!form) {
        throw new NotFoundException(`Form does not exist`);
      }

      return form;
    } catch (error) {
      logError(`Error fetching form`, this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to fetch form');
    }
  }
}
