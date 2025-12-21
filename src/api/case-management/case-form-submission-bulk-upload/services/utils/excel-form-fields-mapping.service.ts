import { Injectable, Logger } from '@nestjs/common';
import { CreateFormFieldSubmissionDto } from 'src/api/form-submission-module/form-submission/dto/form-field-submission/create-form-field-submission.dto';
import { FormFieldEntity } from 'src/api/forms-and-fields/form-field/entites/form-field.entity';
import { FieldType } from 'src/constants/enums/form-fields.enum';
import { FormFieldRowDto } from '../../dto/case-form-submission-row.dto';
import { Uuid } from 'src/common/types/common.type';

type ExcelSystem = '1900' | '1904';

@Injectable()
export class ExcelFormFieldsMappingService {
  private readonly logger = new Logger(ExcelFormFieldsMappingService.name);

  private EXCEL_DATE_SYSTEM: ExcelSystem = '1900';
  private DAY_MS = 86_400_000;
  private BASE_1900 = Date.UTC(1899, 11, 30); // Excel 1900 system
  private excelSerialToDateUTC(
    serial: number,
    sys: ExcelSystem = '1900',
  ): Date {
    const base = sys === '1900' ? this.BASE_1900 : Date.UTC(1904, 0, 1);
    return new Date(base + Math.round(serial) * this.DAY_MS);
  }

  private toIsoDate(d: Date): string {
    // canonical date-only (no local TZ drift)
    return new Date(
      Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()),
    )
      .toISOString()
      .slice(0, 10);
  }

  async mapExcelFormFields({
    formFieldMap,
    allFormFields,
    rowFormFields,
    rowErrors,
  }: {
    formFieldMap: Map<string, Uuid>;
    allFormFields: FormFieldEntity[];
    rowFormFields: FormFieldRowDto[];
    rowErrors: string[];
  }): Promise<CreateFormFieldSubmissionDto[]> {
    const mappedFields: CreateFormFieldSubmissionDto[] = [];
    for (const rowFormField of rowFormFields) {
      const lookupName = rowFormField.formField_name.trim().toLowerCase();
      const form_field_id = formFieldMap.get(lookupName);

      if (!form_field_id) {
        rowErrors.push(`Invalid formField: "${rowFormField.formField_name}"`);
        continue;
      }
      const formFieldMeta = allFormFields.find((f) => f.id === form_field_id);

      if (!formFieldMeta) {
        rowErrors.push(
          `Metadata not found for formField "${rowFormField.formField_name}"`,
        );
        continue;
      }

      let finalRawValue = rowFormField.rawValue;
      const fieldType = formFieldMeta.field?.type;
      const options = formFieldMeta.field?.options ?? [];

      if (formFieldMeta.field?.type === FieldType.DROPDOWN_SINGLE) {
        if (!finalRawValue) {
          if (formFieldMeta.validation_rules?.mandatory) {
            rowErrors.push(
              `Field "${rowFormField.formField_name}" is required`,
            );
          }
          continue;
        }

        const option = options.find((opt) => opt.name === finalRawValue);
        if (!option) {
          rowErrors.push(
            `Invalid option "${finalRawValue}" for field "${rowFormField.formField_name}"`,
          );
          continue;
        }

        finalRawValue = option.id;
      }

      if (fieldType === FieldType.DROPDOWN_MULTI) {
        const values = (
          typeof finalRawValue === 'string'
            ? finalRawValue.split(',')
            : finalRawValue
        )
          .map((v: string) => v.trim())
          .filter(Boolean);

        const optionIds = values
          .map((val) => {
            const opt = formFieldMeta.field.options.find((o) => o.name === val);
            return opt?.id;
          })
          .filter((id) => !!id);

        if (optionIds.length !== values.length) {
          rowErrors.push(
            `Invalid multi-select options for "${rowFormField.formField_name}"`,
          );
          continue;
        }

        finalRawValue = optionIds;
      }

      if (formFieldMeta?.field?.type === FieldType.DATE) {
        const dateValue = rowFormField.rawValue;
        if (!dateValue) continue;
        if (
          typeof dateValue === 'number' ||
          /^\d+(\.0+)?$/.test(String(dateValue))
        ) {
          const d = this.excelSerialToDateUTC(
            Number(dateValue),
            this.EXCEL_DATE_SYSTEM,
          );
          finalRawValue = this.toIsoDate(d); // e.g. "2025-10-10"
        } else if (dateValue instanceof Date) {
          if (isNaN(dateValue.getTime())) {
            rowErrors.push(
              `Field "${rowFormField.formField_name}" invalid Date`,
            );
            continue;
          }
          finalRawValue = this.toIsoDate(dateValue);
        } else if (typeof dateValue === 'string') {
          // Accept already-normalized ISO strings
          const dateString = dateValue.trim();
          const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
          if (!ISO_DATE.test(dateString)) {
            rowErrors.push(
              `Field "${rowFormField.formField_name}" must be YYYY-MM-DD (got "${dateValue}")`,
            );
            continue;
          }
          finalRawValue = dateString;
        } else {
          rowErrors.push(
            `Field "${rowFormField.formField_name}" unsupported type ${typeof dateValue}`,
          );
          continue;
        }
      }

      mappedFields.push({
        form_field_id: formFieldMeta.id,
        rawValue: finalRawValue,
      });
    }
    return mappedFields;
  }
}
