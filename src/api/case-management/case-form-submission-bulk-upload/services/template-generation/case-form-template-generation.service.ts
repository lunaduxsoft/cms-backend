import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Workbook } from 'exceljs';
import { FormFetcherService } from 'src/api/form-submission-module/form-submission/services/fetcher service/form-fetcher.service';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { Uuid } from 'src/common/types/common.type';
import { FieldType } from 'src/constants/enums/form-fields.enum';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { DataSource } from 'typeorm';

@Injectable()
export class CaseFormTemplateGenerationService {
  private readonly logger = new Logger(CaseFormTemplateGenerationService.name);

  constructor(private readonly formFetcherService: FormFetcherService) {}

  async generateFormTemplate(
    tenantConnection: DataSource,
    formId: Uuid,
    user: MinimalUserDto,
  ): Promise<{ buffer: Buffer; formName: string }> {
    try {
      const form = await this.formFetcherService.getFormById(
        tenantConnection,
        formId,
        user.id,
      );
      if (!form) {
        throw new NotFoundException(`Form with ID ${formId} not found`);
      }

      const workbook = new Workbook();
      const sheetName = this.sanitizeSheetName(form.name);

      const sheet = workbook.addWorksheet(`${sheetName} Bulk Upload`);
      const dropdownSheet = workbook.addWorksheet('DropdownData', {
        state: 'hidden',
      });

      const formFields = form.pages.flatMap((p) => p.formFields);

      const requiredFields = new Set(
        formFields
          .filter((formField) => formField.validation_rules?.mandatory)
          .map((formField) => formField.name),
      );

      const headerRow = sheet.addRow(formFields.map((f) => f.name));
      headerRow.eachCell((cell) => {
        const isRequired = requiredFields.has(String(cell.value));
        cell.font = {
          bold: true,
          color: isRequired ? { argb: 'FFFF0000' } : { argb: 'FF000000' },
        };
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFF0F0F0' },
        };
        cell.border = {
          top: { style: 'thin' },
          bottom: { style: 'thin' },
          left: { style: 'thin' },
          right: { style: 'thin' },
        };
      });

      formFields.forEach((formField, idx) => {
        const excelCol = idx + 1;
        if (
          formField.field.type === FieldType.DROPDOWN_SINGLE ||
          formField.field.type === FieldType.DROPDOWN_MULTI
        ) {
          // place options in DropdownData sheet
          // dropdownSheet.getCell(
          //   `${String.fromCharCode(65 + colIndex)}1`,
          // ).value = formField.name;

          // formField.field.options.forEach((opt, i) => {
          //   dropdownSheet.getCell(
          //     `${String.fromCharCode(65 + colIndex)}${i + 2}`,
          //   ).value = opt.name;
          // });

          dropdownSheet.getRow(1).getCell(excelCol).value = formField.name;

          formField.field.options.forEach((opt, i) => {
            dropdownSheet.getRow(i + 2).getCell(excelCol).value = opt.name;
          });

          const colLetter = this.toExcelColumn(excelCol); // ExcelJS is 1-based
          const range = `'DropdownData'!$${colLetter}$2:$${colLetter}$${formField.field.options.length + 1}`;

          // const range = `'DropdownData'!$${String.fromCharCode(65 + colIndex)}$2:$${String.fromCharCode(65 + colIndex)}$${formField.field.options.length + 1}`;
          for (let r = 2; r <= 200; r++) {
            sheet.getRow(r).getCell(excelCol).dataValidation = {
              type: 'list',
              allowBlank: !formField.validation_rules?.mandatory,
              formulae: [range],
              showErrorMessage: true,
              error: `Invalid value for ${formField.name}, select from dropdown.`,
            };
          }
        } else if (formField.field.type === FieldType.NUMBER) {
          for (let r = 2; r <= 200; r++) {
            sheet.getRow(r).getCell(excelCol).dataValidation = {
              type: 'decimal',
              operator: 'between',
              formulae: [0, 999999999999],
              showErrorMessage: true,
              error: `Invalid number for ${formField.name}`,
            };
          }
        } else if (formField.field.type === FieldType.DATE) {
          for (let r = 2; r <= 200; r++) {
            sheet.getRow(r).getCell(excelCol).dataValidation = {
              type: 'date',
              operator: 'between',
              formulae: [new Date(1900, 0, 1), new Date(9999, 11, 31)],
              showErrorMessage: true,
              error: `Invalid date for ${formField.name}`,
            };
          }
        }
      });

      sheet.columns = formFields.map((field) => ({
        // header: field.name,
        key: field.name,
        width: Math.max(field.name.length + 5, 20),
      }));

      sheet.views = [{ state: 'frozen', ySplit: 1 }];

      const arrayBuffer = await workbook.xlsx.writeBuffer();
      const buffer = Buffer.from(arrayBuffer);
      return { buffer, formName: form.name };
    } catch (error) {
      logError(
        'Error while downloading bulk user upload template',
        this.logger,
        error,
      );
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to download bulk form upload template',
          );
    }
  }

  private toExcelColumn(n: number): string {
    let s = '';
    while (n > 0) {
      const m = (n - 1) % 26;
      s = String.fromCharCode(65 + m) + s;
      n = Math.floor((n - 1) / 26);
    }
    return s;
  }

  private sanitizeSheetName(name: string): string {
    let sanitized = name.replace(/[:\\/?*\[\]]/g, ' ');
    sanitized = `${sanitized} Bulk Upload`;
    if (sanitized.length > 31) {
      sanitized = sanitized.substring(0, 28) + '...';
    }
    return sanitized;
  }
}
