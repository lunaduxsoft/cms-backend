import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { ModuleType } from 'src/constants/enums/form-fields.enum';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { EntityManager, In } from 'typeorm';
import { Uuid } from 'src/common/types/common.type';
import { FormFieldEntity } from 'src/api/forms-and-fields/form-field/entites/form-field.entity';
import { FormSubmissionValidator } from 'src/api/form-utils/validators/form-field.validator';
import { FormFieldSubmissionEntity } from 'src/api/form-submission-module/form-submission/entities/form-field-submission.entity';
import { FormSubmissionEntity } from 'src/api/form-submission-module/form-submission/entities/form-submission.entity';
import { FormSubmissionRolloverUtilsService } from './form-submission-rollover-utils.service';
import { FormFieldCopyDownEntity } from 'src/api/forms-and-fields/form-field-copy-down/entities/form-field-copy-down.entity';
import { CreateFormFieldSubmissionDto } from 'src/api/form-submission-module/form-submission/dto/form-field-submission/create-form-field-submission.dto';
import { FormFieldRolloverMapEntity } from '../../form-submission/entities/form-field-roll-over-mapping.entity';
import { UpdateFormSubmissionDto } from '../../form-submission-update/dto/update-form-submission.dto';

@Injectable()
export class FormSubmissionRolloverService {
  private readonly logger = new Logger(FormSubmissionRolloverService.name);
  private validator: FormSubmissionValidator = new FormSubmissionValidator();

  constructor(
    private readonly formSubmissionRolloverUtilsService: FormSubmissionRolloverUtilsService,
  ) {}

  async applyRollOverValuesFromSubmittedFormFields({
    queryRunnerManager,
    caseId,
    moduleType,
    sourceFormSubmissionId,
    submittedFormFields,
    createdById,
  }: {
    queryRunnerManager: EntityManager;
    caseId: Uuid | null;
    moduleType: ModuleType;
    sourceFormSubmissionId: Uuid;
    submittedFormFields: CreateFormFieldSubmissionDto[];
    createdById: Uuid;
  }): Promise<void> {
    try {
      if (!submittedFormFields?.length) return;

      const submittedMap = new Map<Uuid, CreateFormFieldSubmissionDto>();
      for (const formField of submittedFormFields) {
        if (!submittedMap.has(formField.form_field_id))
          submittedMap.set(formField.form_field_id, formField);
      }
      const submittedFieldIds = Array.from(submittedMap.keys());

      const activeCopyDownsForSubmittedFields =
        await this.formSubmissionRolloverUtilsService.getActiveCopyDownConfigs(
          queryRunnerManager,
          submittedFieldIds,
        );

      if (!activeCopyDownsForSubmittedFields.length) return;

      const allTargetFormFieldIds = Array.from(
        new Set(
          activeCopyDownsForSubmittedFields.flatMap((g) =>
            g.copyDowns.map((cd) => cd.copy_to_field_id),
          ),
        ),
      );

      const formFieldRepository =
        queryRunnerManager.getRepository(FormFieldEntity);
      const allTargetFormFields = await formFieldRepository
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
        .where('formFields.id IN (:...ids)', { ids: allTargetFormFieldIds })
        .getMany();

      const targetFormFieldById = new Map<Uuid, FormFieldEntity>(
        allTargetFormFields.map((ff) => [ff.id, ff]),
      );

      await Promise.all(
        activeCopyDownsForSubmittedFields.map((group) => {
          const rolledOverValues = new Map<Uuid, any>();

          for (const copyDown of group.copyDowns) {
            rolledOverValues.set(
              copyDown.copy_from_field_id,
              submittedMap.get(copyDown.copy_from_field_id)?.rawValue ?? null,
            );
          }
          return this.performRollOver({
            queryRunnerManager,
            sourceFormSubmissionId,
            caseId,
            moduleType,
            targetFormId: group.targetFormId,
            targetFormTypeId: group.targetFormTypeId,
            createdById,
            copyDowns: group.copyDowns,
            rolledOverValues,
            targetFormFieldById,
          });
        }),
      );
    } catch (error) {
      logError('Error applying rollover', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to to apply rollover');
    }
  }

  private async performRollOver({
    queryRunnerManager,
    sourceFormSubmissionId,
    caseId,
    moduleType,
    targetFormId,
    targetFormTypeId,
    createdById,
    copyDowns,
    rolledOverValues,
    targetFormFieldById,
  }: {
    queryRunnerManager: EntityManager;
    sourceFormSubmissionId: Uuid;
    caseId: Uuid;
    moduleType: ModuleType;
    targetFormId: Uuid;
    targetFormTypeId: Uuid;
    createdById: Uuid;
    copyDowns: FormFieldCopyDownEntity[];
    rolledOverValues: Map<Uuid, any>;
    targetFormFieldById: Map<Uuid, FormFieldEntity>;
  }) {
    try {
      if (!copyDowns?.length) return;

      const formSubmissionRepository =
        queryRunnerManager.getRepository(FormSubmissionEntity);

      const formFieldSubmissionRepository = queryRunnerManager.getRepository(
        FormFieldSubmissionEntity,
      );

      const rolloverMapRepository = queryRunnerManager.getRepository(
        FormFieldRolloverMapEntity,
      );

      const {
        case_form_mapping_id,
        notice_mapping_id,
        investigation_mapping_id,
      } =
        await this.formSubmissionRolloverUtilsService.resolveCaseFormMappingIds(
          queryRunnerManager,
          caseId,
          moduleType,
          targetFormId,
          targetFormTypeId,
          createdById,
        );

      const targetFormSubmission = await formSubmissionRepository.insert({
        case_id: caseId,
        module_type: moduleType,
        form_id: targetFormId,
        case_form_mapping_id,
        notice_mapping_id,
        investigation_mapping_id,
        submitted_by: createdById,
      });

      const targetFormSubmissionId = targetFormSubmission.identifiers[0].id;
      const targetFormFieldIds = copyDowns.map((cd) => cd.copy_to_field_id);

      const targetFormFields: FormFieldEntity[] = [];
      for (const id of targetFormFieldIds) {
        const entity = targetFormFieldById.get(id);
        if (!entity) {
          this.logger.error(
            `[rollover] Missing FormFieldEntity for id=${id} (form_id=${targetFormId}).`,
          );
          throw new InternalServerErrorException(
            'Target form field metadata not found',
          );
        }
        targetFormFields.push(entity);
      }

      const rolloverSubmissionDtos: CreateFormFieldSubmissionDto[] =
        copyDowns.map((cd) => ({
          form_field_id: cd.copy_to_field_id,
          rawValue: rolledOverValues.get(cd.copy_from_field_id) ?? null,
        }));

      const targetFormFieldSubmissions =
        await this.formSubmissionRolloverUtilsService.validateAndBuildInsertPayloads(
          targetFormSubmissionId,
          createdById,
          targetFormFields,
          rolloverSubmissionDtos,
        );

      if (targetFormFieldSubmissions.length) {
        await formFieldSubmissionRepository.insert(targetFormFieldSubmissions);
      }

      const rolloverMappings = copyDowns.map((copyDown) => ({
        source_form_submission_id: sourceFormSubmissionId,
        source_form_field_id: copyDown.copy_from_field_id,
        target_form_submission_id: targetFormSubmissionId,
        target_form_field_id: copyDown.copy_to_field_id,
      }));

      if (rolloverMappings.length) {
        await rolloverMapRepository.insert(rolloverMappings);
      }
    } catch (error) {
      logError('Error performing rollover', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to to perform rollover');
    }
  }

  async rollOverUpdate(
    queryRunnerManager: EntityManager,
    sourceFormSubmissionId: Uuid,
    updatedFormFields: UpdateFormSubmissionDto['formFields'],
    userId: Uuid,
  ) {
    if (!updatedFormFields?.length) return;

    try {
      const formFieldSubmissionRepository = queryRunnerManager.getRepository(
        FormFieldSubmissionEntity,
      );

      const updatedValues = new Map<Uuid, any>(
        updatedFormFields.map((f) => [
          f.form_field_id,
          { rawValue: (f as any).rawValue },
        ]),
      );

      const updatedFormFieldIds = Array.from(updatedValues.keys());
      // this.logger.log('updatedFieldIds:', updatedFormFieldIds);

      const activeRolloverGroups =
        await this.formSubmissionRolloverUtilsService.getActiveCopyDownConfigs(
          queryRunnerManager,
          updatedFormFieldIds,
        );
      if (!activeRolloverGroups.length) return;

      const targetFormSubmissions =
        await this.formSubmissionRolloverUtilsService.getTargetSubmissionIdsByFormId(
          queryRunnerManager,
          sourceFormSubmissionId,
        );
      if (targetFormSubmissions.size === 0) return;

      const allTargetFormFieldIds = [
        ...new Set(
          activeRolloverGroups.flatMap((g) =>
            g.copyDowns.map((cd) => cd.copy_to_field_id),
          ),
        ),
      ];

      const formFieldMetaById =
        await this.formSubmissionRolloverUtilsService.getFormFieldsById(
          queryRunnerManager,
          allTargetFormFieldIds,
        );

      await Promise.all(
        activeRolloverGroups.map(async (rolloverGroup) => {
          const targetFormSubmissionIds =
            targetFormSubmissions.get(rolloverGroup.targetFormId) || [];
          if (!targetFormSubmissionIds.length) return;

          const relevantCopyDowns = rolloverGroup.copyDowns.filter((cd) =>
            updatedValues.has(cd.copy_from_field_id),
          );
          if (!relevantCopyDowns.length) return;

          const relevantTargetFieldIds = [
            ...new Set(relevantCopyDowns.map((cd) => cd.copy_to_field_id)),
          ];

          // For each target submission of this form, upsert field values
          await Promise.all(
            targetFormSubmissionIds.map(async (targetSubmissionId) => {
              // Fetch existing field submissions in bulk
              const existingSubmissions =
                await formFieldSubmissionRepository.find({
                  select: ['id', 'form_field_id'],
                  where: {
                    form_submission_id: targetSubmissionId,
                    form_field_id: In(relevantTargetFieldIds),
                  },
                });

              const existingByFieldId = new Map(
                existingSubmissions.map((e) => [e.form_field_id as Uuid, e]),
              );

              const inserts: Partial<any>[] = [];
              const updates: Array<{
                id: Uuid;
                data: Partial<any>;
              }> = [];

              for (const copyDown of relevantCopyDowns) {
                const sourceValue = updatedValues.get(
                  copyDown.copy_from_field_id,
                );
                const targetFieldId = copyDown.copy_to_field_id;

                const fieldMeta = formFieldMetaById.get(targetFieldId);
                if (!fieldMeta) {
                  this.logger.error(
                    `[rollOverUpdate] Missing FormFieldEntity for id=${targetFieldId}`,
                  );
                  continue;
                }

                // Run validator (ensures correct typed column)
                const validatedData = this.validator.validateFormFieldValue(
                  fieldMeta,
                  sourceValue,
                );

                const existingRow = existingByFieldId.get(targetFieldId);
                if (existingRow) {
                  updates.push({
                    id: existingRow.id,
                    data: { ...validatedData, updated_by: userId },
                  });
                } else {
                  inserts.push({
                    form_submission_id: targetSubmissionId,
                    form_field_id: targetFieldId,
                    submitted_by: userId,
                    ...validatedData,
                  });
                }
              }

              if (inserts.length) {
                await formFieldSubmissionRepository.insert(inserts);
              }
              if (updates.length) {
                await Promise.all(
                  updates.map((u) =>
                    formFieldSubmissionRepository.update({ id: u.id }, u.data),
                  ),
                );
              }
            }),
          );
        }),
      );
    } catch (error) {
      logError('Error updating rolled over values', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to update rolled over values',
      );
    }
  }
}
