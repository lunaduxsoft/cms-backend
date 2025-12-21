import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { Uuid } from 'src/common/types/common.type';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { CaseFormMappingEntity } from '../case/entities/case-form-mapping.entity';
import { CaseFormTypeMappingEntity } from '../case/entities/case-form-type-mapping.entity';
import { CreateCaseDto } from '../case/dto/create-case.dto';
import { EntityManager } from 'typeorm';
import { CaseEntityHierarchyMappingEntity } from '../case/entities/case-entity-hierarchy-mapping.entity';
import { CaseEntity } from '../case/entities/case.entity';

@Injectable()
export class CaseCreationUtilsService {
  private readonly logger = new Logger(CaseCreationUtilsService.name);

  async createCaseRecord(
    queryRunnerManager: EntityManager,
    tenantSchema: string,
    caseData: Partial<CaseEntity>,
    userId: Uuid,
  ): Promise<Uuid> {
    const caseIdResult = await queryRunnerManager.query(
      `SELECT nextval('${tenantSchema}.case_id_sequence')`,
    );

    const nextCaseId = caseIdResult[0].nextval;
    const formattedCaseId = `FS-${nextCaseId}`;

    const result = await queryRunnerManager.getRepository(CaseEntity).insert({
      ...caseData,
      case_id: formattedCaseId,
      created: { id: userId },
    });

    return result.identifiers[0].id;
  }

  async createEntityHierarchyMappings(
    queryRunnerManager: EntityManager,
    caseId: Uuid,
    entity_hierarchy: CreateCaseDto['entity_hierarchy'],
  ): Promise<void> {
    try {
      const entityMappings = entity_hierarchy.map((entity_hierarchy) => ({
        case_id: caseId,
        level_hierarchy_id: entity_hierarchy.level_hierarchy_id,
        entity_id: entity_hierarchy.entity_id,
      }));

      await queryRunnerManager
        .getRepository(CaseEntityHierarchyMappingEntity)
        .insert(entityMappings);
    } catch (error) {
      logError('Error inserting Entity Hierarchy Mapping', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to insert Entity Hierarchy Mapping',
      );
    }
  }

  async insertFormMappings(
    queryRunnerManager: EntityManager,
    caseId: Uuid,
    form_data: CreateCaseDto['form_data'],
    remaining_forms: CreateCaseDto['remaining_forms'],
  ): Promise<{ caseFormMappingId: Uuid }> {
    try {
      const caseFormTypeMappingRepository = queryRunnerManager.getRepository(
        CaseFormTypeMappingEntity,
      );
      const caseFormMappingRepository = queryRunnerManager.getRepository(
        CaseFormMappingEntity,
      );

      const caseFormTypeMappingMap = new Map<string, Uuid>();

      const caseFormTypeMappingResult =
        await caseFormTypeMappingRepository.insert({
          case_id: caseId,
          form_type_id: form_data.form_type_id,
          sequence_order: form_data.sequence_order,
        });
      const caseFormTypeMappingId = caseFormTypeMappingResult.identifiers[0].id;

      caseFormTypeMappingMap.set(form_data.form_type_id, caseFormTypeMappingId);

      const caseFormMappingResult = await caseFormMappingRepository.insert({
        case_form_type_mapping_id: caseFormTypeMappingId,
        form_id: form_data.form_id,
        sequence_order: form_data.sequence_order,
      });

      for (const formType of remaining_forms) {
        let caseFormTypeMappingId = caseFormTypeMappingMap.get(
          formType.form_type_id,
        );
        if (!caseFormTypeMappingId) {
          const newMapping = await caseFormTypeMappingRepository.insert({
            case_id: caseId,
            form_type_id: formType.form_type_id,
            sequence_order: formType.sequence_order,
          });
          caseFormTypeMappingId = newMapping.identifiers[0].id;

          caseFormTypeMappingMap.set(
            formType.form_type_id,
            caseFormTypeMappingId,
          );
        }

        const insertPromises = formType.forms.map((form) =>
          caseFormMappingRepository.insert({
            case_form_type_mapping_id: caseFormTypeMappingId,
            form_id: form.id,
            sequence_order: form.sequence_order,
          }),
        );
        await Promise.all(insertPromises);
      }
      return {
        caseFormMappingId: caseFormMappingResult.identifiers[0].id,
      };
    } catch (error) {
      logError(
        'Error inserting Form Type and Form Mapping',
        this.logger,
        error,
      );
      throw new InternalServerErrorException(
        'Failed to insert Form Types and Forms',
      );
    }
  }
}
