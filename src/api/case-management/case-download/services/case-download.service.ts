import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { DataSource } from 'typeorm';
import { CaseDownloadDto } from '../dto/case-download.dto';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { CaseFormTypeMappingEntity } from '../../case/entities/case-form-type-mapping.entity';
import { FormSubmissionEntity } from 'src/api/form-submission-module/form-submission/entities/form-submission.entity';
import { CaseDownloadExportService } from './case-download-export.service';
import {
  FormFieldType,
  ModuleType,
} from 'src/constants/enums/form-fields.enum';
import * as fs from 'fs';

@Injectable()
export class CaseDownloadService {
  private readonly logger = new Logger(CaseDownloadService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    private readonly caseFormDownloadExportService: CaseDownloadExportService,
  ) {}

  async downloadFMR(
    tenantConnection: DataSource,
    caseReferenceId: string,
    downloadForms: CaseDownloadDto,
  ): Promise<{ buffer: Buffer; filename: string }> {
    try {
      const caseFormTypeMappingRepo = this.repositoryProvider.getRepository(
        tenantConnection,
        CaseFormTypeMappingEntity,
      );

      const formSubmissionRepo = this.repositoryProvider.getRepository(
        tenantConnection,
        FormSubmissionEntity,
      );

      const caseFormTypeMapping = await caseFormTypeMappingRepo
        .createQueryBuilder('caseFormTypeMapping')
        .leftJoinAndSelect('caseFormTypeMapping.form_type', 'form_type')
        .leftJoinAndSelect(
          'caseFormTypeMapping.case_form_mapping',
          'case_form_mapping',
        )
        .leftJoinAndSelect('case_form_mapping.form', 'form')
        .leftJoinAndSelect('form.pages', 'pages')
        .leftJoinAndSelect('pages.formFields', 'formFields')
        .leftJoinAndSelect('formFields.field', 'field')
        .leftJoinAndSelect(
          'field.options',
          'options',
          'options.is_active = :isActive',
          { isActive: true },
        )
        .leftJoinAndSelect(
          'case_form_mapping.form_submission',
          'form_submission',
        )
        .leftJoinAndSelect(
          'form_submission.form_field_submission',
          'form_field_submission',
        )
        .select([
          'caseFormTypeMapping.id',
          'caseFormTypeMapping.case_id',
          'form_type.name',
          'case_form_mapping.id',
          'case_form_mapping.sequence_order',
          'form.form_entry_type',
          'form.name',
          'form.description',
          'pages.name',
          'pages.sequence_order',
          'pages.description',
          'formFields.id',
          'formFields.name',
          'formFields.sequence_order',
          'formFields.form_field_type',
          'formFields.sub_form_id',
          'formFields.is_internal_form_field',
          'field.type',
          'options.id',
          'options.name',
          'form_submission.id',
          'form_field_submission.form_field_id',
          'form_field_submission.rawValue',
        ])
        .where('case_form_mapping.id IN (:...ids)', {
          ids: downloadForms.formMappingIds,
        })
        .andWhere('formFields.is_internal_form_field = :value', {
          value: downloadForms.includeInternalFormField,
        })
        .orderBy('case_form_mapping.sequence_order', 'ASC')
        .addOrderBy('pages.sequence_order', 'ASC')
        .addOrderBy('formFields.sequence_order', 'ASC')
        .getMany();

      if (!caseFormTypeMapping.length) {
        throw new BadRequestException('No case forms found for export.');
      }

      const caseId = caseFormTypeMapping[0].case_id;
      let normalizedInvestigations: CaseFormTypeMappingEntity[] = [];

      if (downloadForms.includeInvestigation) {
        const caseInvestigationSubmissions = await formSubmissionRepo
          .createQueryBuilder('formSubmission')
          .leftJoinAndSelect(
            'formSubmission.form_field_submission',
            'form_field_submission',
          )
          .leftJoinAndSelect('formSubmission.form', 'form')
          .leftJoinAndSelect('form.pages', 'pages')
          .leftJoinAndSelect('pages.formFields', 'formFields')
          .leftJoinAndSelect('formFields.field', 'field')
          .leftJoinAndSelect(
            'field.options',
            'options',
            'options.is_active = :isActive',
            { isActive: true },
          )
          .select([
            'formSubmission.id',
            'form.form_entry_type',
            'form.name',
            'form.description',
            'pages.name',
            'pages.sequence_order',
            'pages.description',
            'formFields.id',
            'formFields.name',
            'formFields.sequence_order',
            'formFields.is_internal_form_field',
            'formFields.form_field_type',
            'formFields.sub_form_id',
            'field.type',
            'options.id',
            'options.name',
            'form_field_submission.form_field_id',
            'form_field_submission.rawValue',
          ])
          .where('formSubmission.module_type =:type', {
            type: ModuleType.INVESTIGATION,
          })
          .andWhere('formSubmission.case_id = :id', {
            id: caseId,
          })
          // .where('formSubmission.investigation_mapping_id IN (:...ids)', {
          //   ids: downloadForms.investigationMappingIds,
          // })
          .andWhere('formFields.is_internal_form_field = :value', {
            value: downloadForms.includeInternalFormField,
          })
          .orderBy('pages.sequence_order', 'ASC')
          .addOrderBy('formFields.sequence_order', 'ASC')
          .getMany();

        normalizedInvestigations = caseInvestigationSubmissions.map(
          (submission) => ({
            form_type: { name: 'Investigation' },
            case_form_mapping: [
              {
                form: submission.form,
                form_submission: [submission],
              },
            ],
          }),
        ) as CaseFormTypeMappingEntity[];
      }

      const combinedExportData = [
        ...caseFormTypeMapping,
        ...normalizedInvestigations,
      ];

      for (const mapping of combinedExportData) {
        for (const caseFormMapping of mapping.case_form_mapping) {
          const form = caseFormMapping.form;

          for (const page of form.pages) {
            for (const formField of page.formFields) {
              if (
                formField.form_field_type === FormFieldType.SUBFORM &&
                formField.sub_form_id
              ) {
                const subFormId = formField.sub_form_id;

                const subFormSubmissions = await formSubmissionRepo
                  .createQueryBuilder('formSubmission')
                  .leftJoinAndSelect(
                    'formSubmission.form_field_submission',
                    'form_field_submission',
                  )
                  .leftJoinAndSelect('formSubmission.form', 'form')
                  .leftJoinAndSelect('form.pages', 'pages')
                  .leftJoinAndSelect('pages.formFields', 'formFields')
                  .leftJoinAndSelect('formFields.field', 'field')
                  .leftJoinAndSelect(
                    'field.options',
                    'options',
                    'options.is_active = :isActive',
                    { isActive: true },
                  )
                  .where('formSubmission.form_id = :subFormId', { subFormId })
                  .andWhere('formSubmission.case_id = :id', {
                    id: caseId,
                  })
                  .getMany();

                formField['subFormSubmissions'] = subFormSubmissions;
              }
            }
          }
        }
      }
      if (!combinedExportData.length) {
        throw new BadRequestException('No forms found for export.');
      }

      // fs.writeFileSync(
      //   'debug_caseFormTypeMapping.json',
      //   JSON.stringify(combinedExportData, null, 2),
      // );

      const buffer =
        await this.caseFormDownloadExportService.exportFmrSubmissionToExcel(
          combinedExportData,
        );

      const fileName = `Case-${caseReferenceId}-Export`;
      return { buffer, filename: `${fileName}.xlsx` };
    } catch (error) {
      logError('Error retrieving case data', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to retrieve case data');
    }
  }
}
