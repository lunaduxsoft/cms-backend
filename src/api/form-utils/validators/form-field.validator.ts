import { BadRequestException, Logger } from '@nestjs/common';
import { FieldType } from 'src/constants/enums/form-fields.enum';
import { isValidUuid } from 'src/utils/helper-functions/validate-uuid.util';
import { Uuid } from 'src/common/types/common.type';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { isSafeRegex } from 'src/utils/decorators/safe-regex.decorator';
import { FormFieldEntity } from 'src/api/forms-and-fields/form-field/entites/form-field.entity';
import { ValidationRulesDto } from 'src/api/forms-and-fields/form-field/dto/validation-rules.dto';
import { FormFieldValueDto } from 'src/api/form-submission-module/form-submission/dto/form-field-submission/form-field-value.dto';

export class FormSubmissionValidator {
  private readonly logger = new Logger(FormSubmissionValidator.name);

  validateFormFieldValue(
    formField: FormFieldEntity,
    // rawValue: any,
    value: FormFieldValueDto,
  ): FormFieldValueDto {
    try {
      const rules: ValidationRulesDto =
        formField.validation_rules as ValidationRulesDto;
      const fieldName = formField.name;
      const fieldType = formField.field.type;
      const rawValue = value?.rawValue;

      // validate mandatory fields
      if (
        rules?.mandatory &&
        this.isEmpty(rawValue) &&
        fieldType !== FieldType.FILE_UPLOAD
      ) {
        throw new BadRequestException(`Field ${fieldName} is required.`);
      }

      if (
        !rules?.mandatory &&
        this.isEmpty(rawValue) &&
        fieldType !== FieldType.FILE_UPLOAD
      ) {
        return { rawValue };
      }

      switch (fieldType) {
        case FieldType.DROPDOWN_SINGLE:
        case FieldType.CHECKBOX_SINGLE:
        case FieldType.RADIO: {
          this.assertUUID(rawValue, fieldName);
          this.validateOptionExists(formField, rawValue);
          return { rawValue, selected_id: [rawValue] };
        }

        case FieldType.DROPDOWN_MULTI:
        case FieldType.CHECKBOX_MULTI: {
          this.assertArray(rawValue, fieldName);
          rawValue.forEach((value) =>
            this.validateOptionExists(formField, value),
          );
          return { rawValue, selected_id: rawValue };
        }

        case FieldType.NUMBER:
        case FieldType.RATING:
        case FieldType.SLIDER: {
          this.assertNumber(rawValue, fieldName);
          this.validateNumberRange(rawValue, rules, fieldName);
          return { rawValue, number_value: rawValue };
        }

        case FieldType.TEXT:
        case FieldType.TEXT_AREA:
        case FieldType.PASSWORD: {
          let value = rawValue;

          if (value != null && typeof value !== 'string') {
            value = String(value);
          }

          this.assertString(value, fieldName);
          this.validateTextRules(value, rules, fieldName);

          if (rules?.pattern) {
            if (!isSafeRegex(rules.pattern)) {
              throw new BadRequestException(
                `Unsafe regex pattern for ${fieldName}`,
              );
            }
            const regex = new RegExp(rules.pattern);
            if (!regex.test(value)) {
              throw new BadRequestException(
                `Field ${fieldName} does not match the required pattern.`,
              );
            }
          }
          return { rawValue: value, text_value: value };
        }

        case FieldType.DATE: {
          const dateVal = new Date(rawValue);
          if (typeof rawValue === 'number') {
            throw new BadRequestException(
              `Field ${fieldName} must be a valid date string, not a number (${rawValue}).`,
            );
          }

          if (isNaN(dateVal.getTime())) {
            throw new BadRequestException(
              `Field ${fieldName} must be a valid date.`,
            );
          }
          return { rawValue, date_value: dateVal };
        }

        case FieldType.FILE_UPLOAD: {
          if (!rules?.mandatory) {
            return { rawValue };
          }
          const filenames = value?.filenames;
          this.assertArray(filenames, fieldName);
          return { rawValue, filenames: filenames };
        }

        case FieldType.EMAIL: {
          this.assertString(rawValue, fieldName);
          const emailRegex = /\S+@\S+\.\S+/;
          if (!emailRegex.test(rawValue)) {
            throw new BadRequestException(
              `Invalid email format for field ${fieldName}.`,
            );
          }

          return { rawValue, text_value: rawValue };
        }

        case FieldType.BOOLEAN: {
          const booleanVal = rawValue === true || rawValue === 'true';
          return { rawValue, boolean_value: booleanVal };
        }

        default:
          return { rawValue };
      }
    } catch (error) {
      logError('Validation Error', this.logger, error);
      throw error;
    }
  }

  private isEmpty(value: any): boolean {
    return value === undefined || value === null || value === '';
  }

  private assertUUID(value: any, fieldName: string): void {
    if (typeof value !== 'string' || !isValidUuid(value)) {
      throw new BadRequestException(
        `Expected Uuid value for field ${fieldName}.`,
      );
    }
  }

  private assertString(value: any, fieldName: string): void {
    if (typeof value !== 'string') {
      throw new BadRequestException(`Expected string for field ${fieldName}.`);
    }
  }

  private assertNumber(value: any, fieldName: string): void {
    if (typeof value !== 'number') {
      throw new BadRequestException(`Expected number for field ${fieldName}.`);
    }
  }

  private assertArray(value: any, fieldName: string): void {
    if (!Array.isArray(value)) {
      throw new BadRequestException(`Expected array for field ${fieldName}.`);
    }
  }

  private validateOptionExists(field: FormFieldEntity, optionId: Uuid): void {
    const validOptions = field.field.options.map((opt) => opt.id);
    if (!validOptions.includes(optionId)) {
      throw new BadRequestException(`Invalid option for field ${field.name}.`);
    }
  }

  private validateNumberRange(
    value: number,
    rules: ValidationRulesDto,
    fieldName: string,
  ): void {
    if (rules?.minLength !== undefined && value < rules.minLength) {
      throw new BadRequestException(
        `Field ${fieldName} must be at least ${rules.minLength}.`,
      );
    }
    if (rules?.maxLength !== undefined && value > rules.maxLength) {
      throw new BadRequestException(
        `Field ${fieldName} must be no more than ${rules.maxLength}.`,
      );
    }
  }

  private validateTextRules(
    value: string,
    rules: ValidationRulesDto,
    fieldName: string,
  ): void {
    if (rules?.minLength && value.length < rules.minLength) {
      throw new BadRequestException(
        `Field ${fieldName} must be at least ${rules.minLength} characters.`,
      );
    }
    if (rules?.maxLength && value.length > rules.maxLength) {
      throw new BadRequestException(
        `Field ${fieldName} must be no more than ${rules.maxLength} characters.`,
      );
    }
    if (rules?.pattern) {
      if (!isSafeRegex(rules.pattern)) {
        throw new BadRequestException(`Unsafe regex pattern for ${fieldName}`);
      }
      const regex = new RegExp(rules.pattern);
      if (!regex.test(value)) {
        throw new BadRequestException(
          `Field ${fieldName} does not match the required pattern.`,
        );
      }
    }
  }
}
