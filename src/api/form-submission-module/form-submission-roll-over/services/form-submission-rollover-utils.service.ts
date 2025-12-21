import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { FormFieldEntity } from 'src/api/forms-and-fields/form-field/entites/form-field.entity';
import { EntityManager } from 'typeorm';
import { CreateFormFieldSubmissionDto } from '../../form-submission/dto/form-field-submission/create-form-field-submission.dto';
import { Uuid } from 'src/common/types/common.type';
import { FormSubmissionValidator } from 'src/api/form-utils/validators/form-field.validator';
import { ModuleType } from 'src/constants/enums/form-fields.enum';
import { FormFieldRolloverMapEntity } from '../../form-submission/entities/form-field-roll-over-mapping.entity';
import { FormSubmissionEntity } from '../../form-submission/entities/form-submission.entity';
import { FormFieldCopyDownEntity } from 'src/api/forms-and-fields/form-field-copy-down/entities/form-field-copy-down.entity';
import { CaseFormMappingEntity } from 'src/api/case-management/case/entities/case-form-mapping.entity';
import { CaseFormTypeMappingEntity } from 'src/api/case-management/case/entities/case-form-type-mapping.entity';

@Injectable()
export class FormSubmissionRolloverUtilsService {
  private readonly logger = new Logger(FormSubmissionRolloverUtilsService.name);
  private validator: FormSubmissionValidator = new FormSubmissionValidator();

  async getActiveCopyDownConfigs(
    queryRunnerManager: EntityManager,
    submittedFieldIds: Uuid[],
  ): Promise<
    {
      targetFormId: Uuid;
      targetFormTypeId: Uuid;
      copyDowns: FormFieldCopyDownEntity[];
    }[]
  > {
    const rawGroups = await queryRunnerManager
      .getRepository(FormFieldCopyDownEntity)
      .createQueryBuilder('cd')
      .where('cd.copy_from_field_id IN (:...ids)', { ids: submittedFieldIds })
      .andWhere('cd.is_active = true AND cd.is_roll_over = true')
      .select('cd.copy_to_form_id', 'targetFormId')
      .addSelect('cd.copy_to_form_type_id', 'targetFormTypeId')
      .addSelect(
        `
        JSON_AGG(
          json_build_object(
            'copy_from_field_id', cd.copy_from_field_id,
            'copy_to_field_id', cd.copy_to_field_id,
            'copy_to_form_id', cd.copy_to_form_id,
            'copy_to_form_type_id', cd.copy_to_form_type_id
          )
        ) FILTER (WHERE cd.id IS NOT NULL)
        `,
        'copyDowns',
      )
      .groupBy('cd.copy_to_form_id')
      .addGroupBy('cd.copy_to_form_type_id')
      .getRawMany();

    return rawGroups.map((row) => ({
      targetFormId: row.targetFormId,
      targetFormTypeId: row.targetFormTypeId,
      copyDowns: row.copyDowns,
    }));
  }

  async validateAndBuildInsertPayloads(
    formSubmissionId: Uuid,
    userId: Uuid,
    formFields: FormFieldEntity[],
    submittedFields: CreateFormFieldSubmissionDto[],
  ): Promise<any[]> {
    const submittedMap = new Map(
      submittedFields.map((f) => [f.form_field_id, { rawValue: f.rawValue }]),
    );

    return formFields.map((formField) => {
      const value = submittedMap.get(formField.id);
      const validated = this.validator.validateFormFieldValue(formField, value);

      return {
        form_submission_id: formSubmissionId,
        form_field_id: formField.id,
        submitted_by: userId,
        ...validated,
      };
    });
  }

  async resolveCaseFormMappingIds(
    queryRunnerManager: EntityManager,
    caseId: Uuid,
    moduleType: ModuleType,
    formId: Uuid,
    formTypeId: Uuid,
    createdById: Uuid,
  ): Promise<{
    case_form_mapping_id: Uuid | null;
    notice_mapping_id: Uuid | null;
    investigation_mapping_id: Uuid | null;
  }> {
    switch (moduleType) {
      case ModuleType.CASE: {
        const caseFormTypeMappingRepo = queryRunnerManager.getRepository(
          CaseFormTypeMappingEntity,
        );
        const caseFormMappingrepo = queryRunnerManager.getRepository(
          CaseFormMappingEntity,
        );

        const caseFormTypeMapping = await caseFormTypeMappingRepo.findOne({
          where: { case_id: caseId, form_type_id: formTypeId },
          select: ['id'],
        });
        const caseFormMapping = await caseFormMappingrepo.findOne({
          where: {
            case_form_type_mapping_id: caseFormTypeMapping.id,
            form_id: formId,
          },
          select: ['id'],
        });

        if (!caseFormMapping)
          throw new NotFoundException('Case form mapping not found');

        return {
          case_form_mapping_id: caseFormMapping.id,
          notice_mapping_id: null,
          investigation_mapping_id: null,
        };
      }

      // case ModuleType.NOTICE: {
      //   return;
      //   // const noticeMappingRepository =
      //   //   queryRunnerManager.getRepository(NoticeMappingEntity);

      //   // const noticeResult = await noticeMappingRepository.insert({
      //   //   case_id: caseId,
      //   //   form_id: formId,
      //   //   created: { id: createdById },
      //   // });

      //   // return {
      //   //   case_form_mapping_id: null,
      //   //   notice_mapping_id: noticeResult.identifiers[0].id,
      //   //   investigation_mapping_id: null,
      //   // };
      // }

      // case ModuleType.INVESTIGATION: {
      //   const investigationMappingRepository = queryRunnerManager.getRepository(
      //     InvestigationMappingEntity,
      //   );

      //   const investigationResult = await investigationMappingRepository.insert(
      //     {
      //       case_id: caseId,
      //       form_id: formId,
      //       created: { id: createdById },
      //     },
      //   );

      //   return {
      //     case_form_mapping_id: null,
      //     notice_mapping_id: null,
      //     investigation_mapping_id: investigationResult.identifiers[0].id,
      //   };
      // }

      default:
        throw new BadRequestException('Invalid module type');
    }
  }

  async getTargetSubmissionIdsByFormId(
    queryRunnerManager: EntityManager,
    sourceFormSubmissionId: Uuid,
  ): Promise<Map<Uuid, Uuid[]>> {
    const rolloverMapRepository = queryRunnerManager.getRepository(
      FormFieldRolloverMapEntity,
    );

    const rows = await rolloverMapRepository
      .createQueryBuilder('rolloverMap')
      .innerJoin(
        FormSubmissionEntity,
        'targetSubmission',
        'targetSubmission.id = rolloverMap.target_form_submission_id',
      )
      .where(
        'rolloverMap.source_form_submission_id = :sourceFormSubmissionId',
        {
          sourceFormSubmissionId,
        },
      )
      .select('rolloverMap.target_form_submission_id', 'targetSubmissionId')
      .addSelect('targetSubmission.form_id', 'targetFormId')
      .getRawMany<{ targetSubmissionId: Uuid; targetFormId: Uuid }>();

    // group targetSubmissionIds by targetFormId
    return rows.reduce((map, row) => {
      if (!map.has(row.targetFormId)) {
        map.set(row.targetFormId, []);
      }
      map.get(row.targetFormId)!.push(row.targetSubmissionId);
      return map;
    }, new Map<Uuid, Uuid[]>());
  }

  async getFormFieldsById(
    queryRunnerManager: EntityManager,
    formFieldIds: Uuid[],
  ): Promise<Map<Uuid, FormFieldEntity>> {
    if (formFieldIds.length === 0) return new Map();

    const formFieldRepository =
      queryRunnerManager.getRepository(FormFieldEntity);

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
      .where('formFields.id IN (:...ids)', { ids: formFieldIds })
      .getMany();

    return new Map(formFields.map((formField) => [formField.id, formField]));
  }
}
