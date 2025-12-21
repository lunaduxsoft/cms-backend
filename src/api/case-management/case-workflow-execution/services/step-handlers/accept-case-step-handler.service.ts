import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Uuid } from 'src/common/types/common.type';
import { CaseAssignmentEntity } from '../../../case/entities/case-assignment.entity';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { CaseStepStatus } from 'src/constants/enums/case-management/fraud-workflow.enums';
import { CaseStepStatusEntity } from '../../entities/case-step-status.entity';

@Injectable()
export class AcceptCaseStepHandler {
  private readonly logger = new Logger(AcceptCaseStepHandler.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async handleAssignGroupStep(
    tenantConnection: DataSource,
    caseGroupLevelId: Uuid,
    userId: Uuid,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const caseAssignmentRepository =
        queryRunner.manager.getRepository(CaseAssignmentEntity);

      const caseStepStatusRepository =
        queryRunner.manager.getRepository(CaseStepStatusEntity);

      const [assignmentResult, stepStatusResult] = await Promise.all([
        caseAssignmentRepository
          .createQueryBuilder()
          .update(CaseAssignmentEntity)
          .set({ is_active: false })
          .where('case_group_level_id = :caseGroupLevelId', {
            caseGroupLevelId,
          })
          .andWhere('assigned_user_id != :userId', { userId })
          .execute(),

        caseStepStatusRepository
          .createQueryBuilder()
          .update(CaseStepStatusEntity)
          .set({ step_status: CaseStepStatus.COMPLETED })
          .where('case_group_level_id = :caseGroupLevelId', {
            caseGroupLevelId,
          })
          .andWhere('assigned_user_id != :userId', { userId })
          .execute(),
      ]);

      if (assignmentResult.affected === 0 || stepStatusResult.affected === 0) {
        throw new BadRequestException(
          'Case assignment or step status not updated!',
        );
      }
      await queryRunner.commitTransaction();

      return {
        message: 'Case Assigned',
      };
    } catch (error) {
      logError('Error accepting Case', this.logger, error);
      await queryRunner.rollbackTransaction();
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to accept Case');
    } finally {
      await queryRunner.release();
    }
  }
}
