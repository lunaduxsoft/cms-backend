import {
  Injectable,
  Logger,
  NotFoundException,
  HttpException,
  InternalServerErrorException,
} from '@nestjs/common';
import { Workbook } from 'exceljs';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { FormInputInterface } from 'src/common/interface/form-input.interface';
import { FieldType } from 'src/constants/enums/form-fields.enum';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { DataSource } from 'typeorm';
import { CaseTemplateGenerationUtilsService } from './case-template-generation-utils.service';
import { FormRuleTriggerService } from 'src/api/form-rules/services/form-rule-trigger.service';
import { CaseFormMetaDto } from '../../dto/case-form-meta.dto';
import { RemainingFormsDto } from 'src/api/case-management/case/dto/create-case.dto';
import { FormsFetchOutput } from 'src/api/form-rules/dto/forms-output.dto';
import { FormFetchDto } from 'src/api/form-utils/dto/form-fetch.dto';

@Injectable()
export class CaseTemplateGenerationService {
  private readonly logger = new Logger(CaseTemplateGenerationService.name);

  constructor(
    private readonly formRuleTriggerService: FormRuleTriggerService,
    private readonly caseTemplateGenerationUtils: CaseTemplateGenerationUtilsService,
  ) {}

  async generateFormTemplate(
    tenantConnection: DataSource,
    formInput: FormInputInterface,
    user: MinimalUserDto,
  ): Promise<{ buffer: Buffer }> {
    try {
      const formRuleMapping = await this.formRuleTriggerService.triggerFormRule(
        tenantConnection,
        formInput,
        true,
      );

      const formRuleMappingData: FormsFetchOutput = formRuleMapping.data;
      if (!formRuleMappingData) {
        throw new NotFoundException(
          `Form Rule not configured. Please talk to you admin`,
        );
      }
      const form: FormFetchDto =
        formRuleMappingData.firstForm.form_type_mapping[0].form_mapping[0].form;

      const formMetaData: CaseFormMetaDto = {
        form_type_id:
          formRuleMappingData.firstForm.form_type_mapping[0].form_type.id,
        form_id:
          formRuleMappingData.firstForm.form_type_mapping[0].form_mapping[0]
            .form.id,
        sequence_order:
          formRuleMappingData.firstForm.form_type_mapping[0].form_mapping[0]
            .sequence_order,
      };

      const remainingFormsMetaData: RemainingFormsDto[] =
        formRuleMappingData.remainingForms.flatMap((rf) =>
          rf.form_type_mapping.map((formTypeMapping) => ({
            form_type_id: formTypeMapping.form_type.id,
            sequence_order: formTypeMapping.sequence_order,
            forms: formTypeMapping.form_mapping.map((fm) => ({
              id: fm.form.id,
              sequence_order: fm.sequence_order,
            })),
          })),
        );

      const entityHierarchyLevels =
        await this.caseTemplateGenerationUtils.getEntityLevels(
          tenantConnection,
        );

      const productType =
        await this.caseTemplateGenerationUtils.getProductTypeById(
          tenantConnection,
          formInput,
        );

      const workbook = new Workbook();
      const sheetName = this.sanitizeSheetName('Case Bulk Upload');

      const sheet = workbook.addWorksheet(`${sheetName} Bulk Upload`);
      const dropdownSheet = workbook.addWorksheet('DropdownData', {
        state: 'hidden',
      });

      const metaSheet = workbook.addWorksheet('Meta', { state: 'hidden' });
      metaSheet.getCell('A1').value = 'formMetaData';
      metaSheet.getCell('B1').value = JSON.stringify(formMetaData);
      metaSheet.getCell('A2').value = 'remainingFormsMetaData';
      metaSheet.getCell('B2').value = JSON.stringify(remainingFormsMetaData);

      const formFields = form.pages.flatMap((p) => p.formFields);

      //Columm order --pratham
      const columns = [
        { header: 'Product Type', key: 'product_type', mandatory: true },
        ...entityHierarchyLevels
          .sort((a, b) => a.level_hierarchy - b.level_hierarchy)
          .map((level) => ({
            header: level.name,
            key: level.name.toLowerCase(),
            mandatory: true,
          })),
        ...formFields.map((f) => ({
          header: f.name,
          key: f.name,
          mandatory: !!f.validation_rules?.mandatory,
          fieldType: f.field.type,
          options: f.field.options,
        })),
      ];

      const headerRow = sheet.addRow(columns.map((col) => col.header));
      headerRow.eachCell((cell, colNumber) => {
        const colDef = columns[colNumber - 1];
        cell.font = {
          bold: true,
          color: colDef.mandatory ? { argb: 'FFFF0000' } : { argb: 'FF000000' },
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

      dropdownSheet.getCell('A1').value = 'Product Type';
      dropdownSheet.getCell('A2').value = productType.name;
      const productTypeRange = `'DropdownData'!$A$2:$A$2`;

      for (let r = 2; r <= 200; r++) {
        sheet.getRow(r).getCell(1).dataValidation = {
          type: 'list',
          allowBlank: false,
          formulae: [productTypeRange],
          showErrorMessage: true,
          error: 'Select a valid Product Type.',
        };
      }

      for (let i = 0; i < entityHierarchyLevels.length; i++) {
        const colIdx = i + 2; // starts after product type
        for (let r = 2; r <= 200; r++) {
          sheet.getRow(r).getCell(colIdx).dataValidation = {
            type: 'custom',
            allowBlank: false,
            formulae: ['LEN(TRIM(INDIRECT("RC",0)))>0'],
            showErrorMessage: true,
            error: `Field ${entityHierarchyLevels[i].name} is mandatory.`,
          };
        }
      }

      formFields.forEach((formField, idx) => {
        const colIndex =
          columns.findIndex((c) => c.header === formField.name) + 1;
        const colLetter = this.toExcelColumn(colIndex);

        const excelCol = idx + 2 + entityHierarchyLevels.length;
        if (
          formField.field.type === FieldType.DROPDOWN_SINGLE ||
          formField.field.type === FieldType.DROPDOWN_MULTI
        ) {
          dropdownSheet.getRow(1).getCell(excelCol).value = formField.name;

          formField.field.options.forEach((opt, i) => {
            dropdownSheet.getRow(i + 2).getCell(excelCol).value = opt.name;
          });

          const range = `'DropdownData'!$${colLetter}$2:$${colLetter}$${formField.field.options.length + 1}`;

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

      sheet.columns = columns.map((col) => ({
        // header: field.name,
        key: col.key,
        width: Math.max(col.header.length + 5, 20),
      }));

      sheet.views = [{ state: 'frozen', ySplit: 1 }];

      const arrayBuffer = await workbook.xlsx.writeBuffer();
      const buffer = Buffer.from(arrayBuffer);
      return { buffer };
    } catch (error) {
      logError(
        'Error while downloading bulk case upload template',
        this.logger,
        error,
      );
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to download bulk case upload template',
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
