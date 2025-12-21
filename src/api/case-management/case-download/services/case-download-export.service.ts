import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import * as ExcelJS from 'exceljs';
import { toZonedTime, format } from 'date-fns-tz';
import { FormSubmissionEntity } from 'src/api/form-submission-module/form-submission/entities/form-submission.entity';
import { FormFieldEntity } from 'src/api/forms-and-fields/form-field/entites/form-field.entity';
import { FormEntity } from 'src/api/forms-and-fields/form/entities/form.entity';
import { FieldType, FormFieldType } from 'src/constants/enums/form-fields.enum';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { CaseFormTypeMappingEntity } from '../../case/entities/case-form-type-mapping.entity';
import * as fs from 'fs';

@Injectable()
export class CaseDownloadExportService {
  private readonly logger = new Logger(CaseDownloadExportService.name);

  async exportFmrSubmissionToExcel(data: CaseFormTypeMappingEntity[]) {
    try {
      if (!data?.length) {
        throw new BadRequestException('No form mappings to export.');
      }

      const workbook = new ExcelJS.Workbook();
      const grouped = this.groupBy(
        data,
        (m) => m.form_type?.name || 'UnknownFormType',
      );

      for (const [formTypeName, group] of Object.entries(grouped)) {
        const sheetName = this.sanitizeSheetName(formTypeName);
        const sheet = workbook.addWorksheet(sheetName);
        let row = 1;

        for (const mapping of group) {
          const formMappings = mapping.case_form_mapping;
          for (const formMapping of formMappings) {
            const { form, form_submission } = formMapping;

            if (form.form_entry_type === 'SINGLE') {
              // Section-wise layout
              row = this.writeSectionWiseVerticalLayout(
                sheet,
                form,
                form_submission[0],
                row,
              );
            } else {
              // Tabular layout
              row = this.writeTabularLayout(
                sheet,
                form,
                form_submission || [],
                row,
              );
            }
          }
        }
        row += 2;

        sheet.eachRow((row) => {
          row.eachCell((cell) => {
            cell.alignment = { wrapText: true, vertical: 'top' };
            cell.border = this.fullBorder();
          });
        });

        // Auto-fit column widths
        sheet.columns.forEach((column) => {
          let maxLength = 10;
          const maxWidth = 50;
          column.eachCell({ includeEmpty: true }, (cell) => {
            const cellValue = cell.value?.toString() || '';
            maxLength = Math.max(maxLength, cellValue.length + 2);
          });
          column.width = Math.min(maxLength, maxWidth);
        });
      }

      // Wrap text, top align, and apply border to all cells

      const arrayBuffer = await workbook.xlsx.writeBuffer();
      return Buffer.from(arrayBuffer);
    } catch (error) {
      logError('Error exporting to excel', this.logger, error);
      throw new InternalServerErrorException('Failed to export to excel');
    }
  }

  writeSectionWiseVerticalLayout(
    sheet: ExcelJS.Worksheet,
    form: FormEntity,
    submission: FormSubmissionEntity,
    startRow: number,
  ): number {
    const rawMap = new Map<string, any>();
    submission?.form_field_submission?.forEach((f) =>
      rawMap.set(f.form_field_id, f.rawValue),
    );
    // Form name
    sheet.getCell(`A${startRow}`).value = form.name;
    sheet.getCell(`A${startRow}`).font = { bold: true };
    startRow += 2;

    for (const page of form.pages || []) {
      // Page name
      sheet.getCell(`A${startRow}`).value = page.name;
      sheet.getCell(`A${startRow}`).font = {
        bold: true,
        color: { argb: 'FF000000' },
      };
      startRow++;

      const sections = this.groupFieldsBySection(page.formFields || []);
      for (const [sectionName, formFields] of Object.entries(sections)) {
        // Section name
        sheet.getCell(`A${startRow}`).value = sectionName;
        sheet.getCell(`A${startRow}`).font = { bold: true };
        startRow++;

        for (const formField of formFields.sort(
          (a, b) => a.sequence_order - b.sequence_order,
        )) {
          const nameCell = sheet.getCell(`A${startRow}`);
          const valueCell = sheet.getCell(`B${startRow}`);

          nameCell.value = formField.name;

          const rawValue = rawMap.get(formField.id);
          valueCell.value = this.getDisplayValue(rawValue, formField.field);

          nameCell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFD3D3D3' }, // light grey color
          };

          startRow++;

          // SUBFORM HANDLING //pratham
          if (
            formField.form_field_type === FormFieldType.SUBFORM &&
            formField.subFormSubmissions?.length
          ) {
            // this.logger.debug(
            //   'formField.subFormSubmissions :',
            //   formField.subFormSubmissions,
            // );

            startRow = this.writeTabularLayout(
              sheet,
              formField.subFormSubmissions[0].form,
              formField.subFormSubmissions,
              startRow,
            );
          }
          // SUBFORM HANDLING //pratham
        }
        startRow += 1;
      }
      startRow += 1;
    }

    return startRow;
  }

  writeTabularLayout(
    sheet: ExcelJS.Worksheet,
    form: FormEntity,
    submissions: FormSubmissionEntity[],
    startRow: number,
  ): number {
    startRow++;
    const titleCell = sheet.getCell(`A${startRow}`);
    titleCell.value = form.name;
    titleCell.font = { bold: true };
    titleCell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFD3D3D3' }, // light gray background
    };
    titleCell.alignment = { wrapText: true, vertical: 'middle' };
    titleCell.border = this.fullBorder();

    const formFieldsCount = (form.pages || [])
      .flatMap((pages) => pages.formFields || [])
      .filter((formFields) => formFields.field !== null).length;

    if (formFieldsCount > 1) {
      sheet.mergeCells(startRow, 1, startRow, formFieldsCount);
    }

    const formFields = (form.pages || [])
      .flatMap((pages) => pages.formFields || [])
      .filter((formFields) => formFields.field !== null)
      .sort((a, b) => a.sequence_order - b.sequence_order);

    const fieldIdToName = formFields.reduce(
      (map, formField) => {
        map[formField.id] = formField.name;
        return map;
      },
      {} as Record<string, string>,
    );

    const fieldIdToFieldDef = formFields.reduce(
      (map, formField) => {
        map[formField.id] = formField.field;
        return map;
      },
      {} as Record<
        string,
        { type: FieldType; options?: { id: string; name: string }[] }
      >,
    );

    const formFieldIds = formFields.map((formField) => formField.id);

    startRow++;
    // Write headers
    formFieldIds.forEach((fid, colIndex) => {
      const cell = sheet.getCell(startRow, colIndex + 1);
      cell.value = fieldIdToName[fid];
      cell.font = { bold: true };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFD3D3D3' },
      };
      cell.alignment = { wrapText: true, vertical: 'middle' };
      cell.border = this.fullBorder();
    });

    // Write each submission
    for (const submission of submissions) {
      startRow++;
      formFieldIds.forEach((formFieldId, colIndex) => {
        const cell = sheet.getCell(startRow, colIndex + 1);
        const rawValue = submission.form_field_submission?.find(
          (f) => f.form_field_id === formFieldId,
        )?.rawValue;

        const fieldDef = fieldIdToFieldDef[formFieldId];
        cell.value = this.getDisplayValue(rawValue, fieldDef);
        cell.alignment = { wrapText: true, vertical: 'top' };
        cell.border = this.fullBorder();
      });
    }
    startRow += 2;

    return startRow;
  }

  getDisplayValue(
    rawValue: any,
    field: { type: FieldType; options?: { id: string; name: string }[] },
  ): string {
    if (!field) {
      return String(rawValue ?? '');
    }

    if (
      rawValue !== undefined &&
      (field.type === FieldType.DROPDOWN_SINGLE ||
        field.type === FieldType.DROPDOWN_MULTI ||
        field.type === FieldType.RADIO)
    ) {
      const options = field.options ?? [];
      if (Array.isArray(rawValue)) {
        return rawValue
          .map((id) => options.find((opt) => opt.id === id)?.name ?? id)
          .join(', ');
      } else {
        return options.find((opt) => opt.id === rawValue)?.name ?? rawValue;
      }
    }

    if (field.type === FieldType.DATE) {
      const date = new Date(rawValue);
      if (isNaN(date.getTime())) return rawValue;

      const zoned = toZonedTime(date, 'Asia/Kolkata');
      return format(zoned, 'dd/MM/yyyy');
    }

    return rawValue ?? '';
  }

  groupFieldsBySection(formFields: FormFieldEntity[]): Record<string, any[]> {
    const grouped: Record<string, any[]> = {};
    let currentSection = '';

    for (const formField of formFields) {
      const isSectionHeader =
        formField.field === null &&
        formField.form_field_type !== FormFieldType.SUBFORM;

      if (isSectionHeader) {
        currentSection = formField.name || 'Section';
        if (!grouped[currentSection]) grouped[currentSection] = [];
      } else {
        if (!grouped[currentSection]) grouped[currentSection] = [];
        grouped[currentSection].push(formField);
      }
    }
    return grouped;
  }

  sanitizeSheetName(name: string): string {
    // Remove only the invalid characters and trim to 31 chars
    return name.replace(/[:\\/?*\[\]]/g, '').substring(0, 31);
  }

  groupBy<T>(array: T[], keyFn: (item: T) => string): Record<string, T[]> {
    return array.reduce(
      (acc, item) => {
        const key = keyFn(item);
        if (!acc[key]) acc[key] = [];
        acc[key].push(item);
        return acc;
      },
      {} as Record<string, T[]>,
    );
  }

  fullBorder(): ExcelJS.Borders {
    return {
      top: { style: 'thin' },
      left: { style: 'thin' },
      bottom: { style: 'thin' },
      right: { style: 'thin' },
      diagonal: { style: undefined }, // explicitly set to undefined
    };
  }
}
