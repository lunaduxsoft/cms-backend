import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Uuid } from 'src/common/types/common.type';
import { EntityManager, Repository } from 'typeorm';
import { CaseStepStatusEntity } from '../../entities/case-step-status.entity';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { plainToInstance } from 'class-transformer';
import { ActiveCaseStepDto } from '../../dto/case-workflow-progress/case-active-step.dto';
import { CaseRemarkEntity } from 'src/api/case-management/case-remark/entities/case-remark.entity';
import { ExecuteCaseStepDto } from '../../dto/execute-step.dto';
import { CaseAssignmentEntity } from '../../../case/entities/case-assignment.entity';
import { CaseAsigneeType } from 'src/constants/enums/case-management/fraud-workflow.enums';
import { CaseUserLevelDto } from '../../dto/case-user-level/case-user-level.dto';
import { UserLevelRole } from 'src/constants/enums/case-management/fraud-workflow.enums';
import { CaseWorkflowGroupDocumentEntity } from 'src/api/case-management/case-workflow-manager/entities/case-workflow-group-document.entity';
import { CaseEntity } from 'src/api/case-management/case/entities/case.entity';
import { CaseWorkflowUserLevelEntity } from 'src/api/case-management/case-workflow-manager/entities/case-workflow-user-level.entity';

@Injectable()
export class CaseWorkflowUtilityService {
  private readonly logger = new Logger(CaseWorkflowUtilityService.name);

  async validateDocumentUpload(
    queryRunnerManager: EntityManager,
    caseGroupLevelId: Uuid,
  ): Promise<void> {
    try {
      const caseGroupDocumentRepository = queryRunnerManager.getRepository(
        CaseWorkflowGroupDocumentEntity,
      );

      const caseMandatoryDocuments = await caseGroupDocumentRepository
        .createQueryBuilder('caseDocument')
        .select([
          'caseDocument.case_group_level_id',
          'caseDocument.is_uploaded',
          'caseDocument.isMandatory',
        ])
        .where('caseDocument.case_group_level_id = :caseGroupLevelId', {
          caseGroupLevelId,
        })
        .andWhere('caseDocument.isMandatory = true')
        .getMany();

      if (caseMandatoryDocuments.length === 0) return;

      const allUploaded = caseMandatoryDocuments.every(
        (doc) => doc.is_uploaded,
      );

      if (!allUploaded) {
        throw new BadRequestException(
          'All mandatory documents must be uploaded before proceeding.',
        );
      }
    } catch (error) {
      logError(
        'Error fetching case documents in group level',
        this.logger,
        error,
      );
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to fetch case documents in group level',
          );
    }
  }

  async createCaseRemark(
    queryRunnerManager: EntityManager,
    caseId: Uuid,
    executeCaseStep: ExecuteCaseStepDto,
    userId: Uuid,
  ): Promise<Uuid> {
    try {
      const caseRemarkRepository =
        queryRunnerManager.getRepository(CaseRemarkEntity);

      const remarkResult = await caseRemarkRepository.insert({
        case_id: caseId,
        remark: executeCaseStep.remark,
        created: { id: userId },
      });

      return remarkResult.identifiers[0].id;
    } catch (error) {
      logError('Error Creating New CaseRemark', this.logger, error);
      if (error.code === '23505') {
        throw new ConflictException(
          'Duplicate case remark detected. Please enter a different remark.',
        );
      }
      throw new InternalServerErrorException('Failed to create Case Remark');
    }
  }

  async insertCaseAssignment({
    queryRunnerManager,
    caseId,
    userLevel,
  }: {
    queryRunnerManager: EntityManager;
    caseId: Uuid;
    userLevel: CaseUserLevelDto;
  }): Promise<void> {
    try {
      const caseAsignmentRepository =
        queryRunnerManager.getRepository(CaseAssignmentEntity);

      const assigneeType =
        userLevel?.assigned_role === UserLevelRole.GROUP_ACTION
          ? CaseAsigneeType.GROUP
          : CaseAsigneeType.USER;

      const assignedGroupId = userLevel?.case_group_level?.group_id;

      await caseAsignmentRepository.insert({
        case_id: caseId,
        case_group_level_id: userLevel.case_group_level_id,
        case_user_level_id: userLevel.id,
        assignee_type: assigneeType,
        assigned_user_id: userLevel.assigned_user_id ?? null,
        assigned_group_id: assignedGroupId ?? null,
      });
    } catch (error) {
      logError('Error creating case assignment', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to creating case assignment',
          );
    }
  }

  async updateCaseAssignment(
    queryRunnerManager: EntityManager,
    caseId: Uuid,
    case_group_level_id: Uuid | null,
    case_user_level_id?: Uuid | null,
  ): Promise<void> {
    try {
      const caseAsignmentRepository =
        queryRunnerManager.getRepository(CaseAssignmentEntity);

      const updateCondition: any = {
        case_id: caseId,
        case_group_level_id: case_group_level_id,
        is_active: true,
      };

      if (case_user_level_id) {
        // User-level assignment
        updateCondition.case_user_level_id = case_user_level_id;
        // updateCondition.assignee_type = CaseAsigneeType.USER;
      }
      // else {
      //   // Group-level assignment
      //   updateCondition.assignee_type = CaseAsigneeType.GROUP;
      // }

      await caseAsignmentRepository.update(updateCondition, {
        is_active: false,
      });
    } catch (error) {
      logError('Error updating case assignment', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to updating case assignment',
          );
    }
  }

  async updateCase({
    queryRunnerManager,
    caseId,
    case_status_id,
    case_sub_status_id,
  }: {
    queryRunnerManager: EntityManager;
    caseId: Uuid;
    case_status_id: Uuid;
    case_sub_status_id: Uuid;
  }): Promise<void> {
    try {
      const caseRepository = queryRunnerManager.getRepository(CaseEntity);

      const updateCaseData: Partial<CaseEntity> = {};

      if (case_status_id) {
        updateCaseData.case_status_id = case_status_id;
      }

      if (case_sub_status_id) {
        updateCaseData.case_sub_status_id = case_sub_status_id;
      }

      if (Object.keys(updateCaseData).length === 0) {
        return;
      }

      await caseRepository.update(caseId, updateCaseData);
    } catch (error) {
      logError('Error updating case assignment', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to updating case assignment',
          );
    }
  }

  async replaceAssignedUser(
    queryRunnerManager: EntityManager,
    executeStep: ExecuteCaseStepDto,
  ) {
    try {
      const caseUserLevelRepository = queryRunnerManager.getRepository(
        CaseWorkflowUserLevelEntity,
      );

      const caseAssignmentRepository =
        queryRunnerManager.getRepository(CaseAssignmentEntity);

      const caseStepStatusRepository =
        queryRunnerManager.getRepository(CaseStepStatusEntity);

      const caseAssignmentResult = await caseAssignmentRepository.update(
        {
          case_user_level_id: executeStep.case_user_level_id,
          case_group_level_id: executeStep.case_group_level_id,
        },
        { assigned_user_id: executeStep.assign_to_user_id },
      );

      if (caseAssignmentResult.affected === 0) {
        throw new InternalServerErrorException(
          'Failed to update case assignment',
        );
      }

      const userLevelResult = await caseUserLevelRepository.update(
        executeStep.case_user_level_id,
        { assigned_user_id: executeStep.assign_to_user_id },
      );

      if (userLevelResult.affected === 0) {
        throw new InternalServerErrorException(
          'Failed to update case user level',
        );
      }

      const caseStatusResult = await caseStepStatusRepository.update(
        executeStep.case_step_id,
        { assigned_user_id: executeStep.assign_to_user_id },
      );

      if (caseStatusResult.affected === 0) {
        throw new InternalServerErrorException('Failed to update case step');
      }
    } catch (error) {
      logError('Error replacing assigned user', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to replace assigned user');
    }
  }
}
