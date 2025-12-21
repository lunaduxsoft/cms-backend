import {
  NotFoundException,
  HttpException,
  InternalServerErrorException,
  Logger,
  Injectable,
} from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { CaseWorkflowGroupLevelEntity } from 'src/api/case-management/case-workflow-manager/entities/case-workflow-group-level.entity';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { DataSource } from 'typeorm';
import { Uuid } from 'src/common/types/common.type';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { CaseGroupLevelListDto } from '../../dto/case-group-level-list.dto';
@Injectable()
export class CaseWorkflowGroupLevelService {
  private readonly logger = new Logger(CaseWorkflowGroupLevelService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async getCaseWorkflowGroupLevel(
    tenantConnection: DataSource,
    caseId: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const caseGroupLevelRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CaseWorkflowGroupLevelEntity,
      );

      const groupLevels = await caseGroupLevelRepository
        .createQueryBuilder('caseGroupLevel')
        .leftJoinAndSelect('caseGroupLevel.group', 'group')
        .select([
          'caseGroupLevel.id',
          'caseGroupLevel.sequence_order',
          'group.id',
          'group.name',
        ])
        .where('caseGroupLevel.case_id = :caseId', { caseId: caseId })
        .orderBy('caseGroupLevel.sequence_order', 'ASC')
        .getMany();

      if (!groupLevels.length) {
        throw new NotFoundException('No group levels exist for this case');
      }

      return {
        data: plainToInstance(CaseGroupLevelListDto, groupLevels, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      logError(
        `Error fetching Group Levels for case ${caseId}`,
        this.logger,
        error,
      );
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to fetch Workflow Group Levels',
          );
    }
  }
}
