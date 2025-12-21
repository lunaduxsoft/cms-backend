import { Injectable, Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { EntityHierarchyEntity } from 'src/api/entity-hierarchy-module/entity-hierarchy/entities/entity-hierarchy.entity';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { CaseBulkUploadRowDto } from '../../dto/case-bulk-upload.dto';
import { EntityLevelEntity } from 'src/api/entity-hierarchy-module/entity-level/entities/entity-level.entity';
import { Uuid } from 'src/common/types/common.type';
import { FormFieldEntity } from 'src/api/forms-and-fields/form-field/entites/form-field.entity';
import { TransformedCaseRowDto } from '../../dto/transformed-case-row.dto';
import { CaseBulkUploadUtilsService } from '../upload/case-bulk-upload-utils.service';
import { CaseTemplateGenerationUtilsService } from '../template-generation/case-template-generation-utils.service';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { ExcelFormFieldsMappingService } from 'src/api/case-management/case-form-submission-bulk-upload/services/utils/excel-form-fields-mapping.service';

@Injectable()
export class CaseBulkUploadProcessorService {
  private readonly logger = new Logger(CaseBulkUploadProcessorService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    private readonly caseTemplateUtilsService: CaseTemplateGenerationUtilsService,
    private readonly caseUploadUtilsService: CaseBulkUploadUtilsService,
    private readonly excelFormFieldsMappingService: ExcelFormFieldsMappingService,
  ) {}

  async preprocessCaseBulkRows(
    tenantConnection: DataSource,
    rawRows: any[],
  ): Promise<CaseBulkUploadRowDto[]> {
    const entityLevels =
      await this.caseTemplateUtilsService.getEntityLevels(tenantConnection);
    const entityLevelNames = entityLevels.map((lvl) => lvl.name.toLowerCase());

    const processedRows: CaseBulkUploadRowDto[] = rawRows.map((row, idx) => {
      const entityHierarchy: Record<string, string> = {};
      const formFields: {
        formField_name: string;
        rawValue: any;
      }[] = [];
      let productType: string | undefined;

      for (const [rawKey, val] of Object.entries(row)) {
        const normalizedKey = String(rawKey).trim().toLowerCase();

        if (normalizedKey === 'product type') {
          productType = val ? String(val).trim() : undefined;
          continue;
        }

        if (entityLevelNames.includes(normalizedKey)) {
          entityHierarchy[normalizedKey] = val ? String(val).trim() : '';
        } else {
          formFields.push({
            formField_name: normalizedKey,
            rawValue: val,
          });
        }
      }

      return {
        rowNumber: idx + 1,
        productType,
        entityHierarchy,
        formFields,
      };
    });

    return processedRows;
  }

  async transformCaseUploadRow(
    tenantConnection: DataSource,
    entityLevels: EntityLevelEntity[],
    formFieldMap: Map<string, Uuid>,
    allFormFields: FormFieldEntity[],
    processedRow: CaseBulkUploadRowDto,
    rowErrors,
  ): Promise<{
    success: boolean;
    data?: TransformedCaseRowDto;
  }> {
    try {
      const entityRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        EntityHierarchyEntity,
      );

      const mappedProductType =
        await this.caseUploadUtilsService.getProductTypeByName(
          tenantConnection,
          processedRow.productType,
          rowErrors,
        );

      if (!mappedProductType) {
        return { success: false };
      }

      const mappedEntities =
        await this.caseUploadUtilsService.mapEntityDataToIds(
          entityRepository,
          entityLevels,
          processedRow.entityHierarchy,
          rowErrors,
        );

      if (rowErrors.length || !mappedEntities || mappedEntities.length === 0) {
        return { success: false };
      }

      const mappedFormFields =
        await this.excelFormFieldsMappingService.mapExcelFormFields({
          formFieldMap,
          allFormFields,
          rowFormFields: processedRow.formFields,
          rowErrors,
        });

      if (rowErrors.length) {
        return { success: false };
      }

      return {
        success: true,
        data: {
          mappedEntities: mappedEntities,
          mappedFormFields: mappedFormFields,
          mappedProductType: mappedProductType.id,
        },
      };
    } catch (error) {
      logError('Error mapping bulk case rows', this.logger, error);
      return { success: false };
    }
  }
}
