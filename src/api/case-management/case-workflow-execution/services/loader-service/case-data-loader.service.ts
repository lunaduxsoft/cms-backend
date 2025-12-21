import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { Uuid } from 'src/common/types/common.type';
import { CaseEntity } from 'src/api/case-management/case/entities/case.entity';

@Injectable()
export class CaseDataLoaderService {
  private readonly logger = new Logger(CaseDataLoaderService.name);

  async loadCaseData(
    queryRunnerManager: EntityManager,
    caseId: Uuid,
  ): Promise<CaseEntity> {
    try {
      const caseRepository = queryRunnerManager.getRepository(CaseEntity);

      const caseData = await caseRepository
        .createQueryBuilder('case')
        .leftJoinAndSelect(
          'case.entity_hierarchy_mapping',
          'entity_hierarchy_mapping',
        )
        .leftJoinAndSelect(
          'case.case_form_field_mapping',
          'case_form_field_mapping',
        )
        .select([
          'case.id',
          'case.product_type_id',
          'entity_hierarchy_mapping.level_hierarchy_id',
          'entity_hierarchy_mapping.entity_id',
          'case_form_field_mapping.form_field_id',
          'case_form_field_mapping.rawValue',
        ])
        .where('case.id = :id', { id: caseId })
        .getOne();

      if (!caseData) {
        throw new NotFoundException(
          `Case Data with ID ${caseId} does not exist`,
        );
      }
      return caseData;
    } catch (error) {
      logError(
        `Error fetching case data with id : ${caseId}`,
        this.logger,
        error,
      );
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to fetch case data');
    }
  }
}
