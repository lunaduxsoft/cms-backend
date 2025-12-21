import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Uuid } from 'src/common/types/common.type';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { DataSource, EntityManager } from 'typeorm';
import { plainToInstance } from 'class-transformer';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { CaseUserLevelListDto } from '../../dto/case-user-level/case-user-level-list.dto';
import { CaseUserLevelDto } from '../../dto/case-user-level/case-user-level.dto';
import { ActiveCaseStepDto } from '../../dto/case-workflow-progress/case-active-step.dto';
import { ExecuteCaseStepDto } from '../../dto/execute-step.dto';
import { CaseWorkflowUserLevelEntity } from 'src/api/case-management/case-workflow-manager/entities/case-workflow-user-level.entity';

@Injectable()
export class CaseWorkflowUserLevelService {
  private readonly logger = new Logger(CaseWorkflowUserLevelService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async getCaseWorkflowUserLevels(
    tenantConnection: DataSource,
    caseGroupLevelId: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const caseUserLevelRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CaseWorkflowUserLevelEntity,
      );

      const userLevels = await caseUserLevelRepository
        .createQueryBuilder('caseUserLevel')
        .leftJoinAndSelect('caseUserLevel.assigned_user', 'assigned_user')
        .select([
          'caseUserLevel.id',
          'caseUserLevel.sequence_order',
          'assigned_user.first_name',
          'assigned_user.middle_name',
          'assigned_user.last_name',
          'assigned_user.email_id',
        ])
        .where('caseUserLevel.case_group_level_id = :id', {
          id: caseGroupLevelId,
        })
        .orderBy('caseUserLevel.sequence_order', 'ASC')
        .getMany();

      if (!userLevels.length) {
        throw new NotFoundException(
          'No user levels exist for this group level',
        );
      }

      return {
        data: plainToInstance(CaseUserLevelListDto, userLevels, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      logError(
        `Error fetching User Levels for group level : ${caseGroupLevelId}`,
        this.logger,
        error,
      );
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to fetch Workflow User Levels',
          );
    }
  }

  async assignUserInCaseWorkflowUserLevel(
    queryRunnerManager: EntityManager,
    caseUserLevelId: Uuid,
    assigneeUserID: Uuid,
  ) {
    try {
      const caseUserLevelRepository = queryRunnerManager.getRepository(
        CaseWorkflowUserLevelEntity,
      );

      const updateResult = await caseUserLevelRepository.update(
        caseUserLevelId,
        {
          assigned_user_id: assigneeUserID,
        },
      );

      if (updateResult.affected === 0) {
        throw new NotFoundException('Case User Level does not exist');
      }
    } catch (error) {
      logError(
        'Error while creating remark or updating case',
        this.logger,
        error,
      );
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to create remark or update case',
          );
    }
  }

  async getCurrentUserLevel(
    queryRunnerManager: EntityManager,
    caseUserLevelId: Uuid,
  ): Promise<CaseUserLevelDto> {
    try {
      const caseUserLevelRepository = queryRunnerManager.getRepository(
        CaseWorkflowUserLevelEntity,
      );
      const userLevel = await caseUserLevelRepository
        .createQueryBuilder('userLevel')
        .leftJoinAndSelect('userLevel.case_group_level', 'case_group_level')
        .select([
          'userLevel.id',
          'userLevel.case_group_level_id',
          'userLevel.assigned_user_id',
          'userLevel.assigned_role',
          'case_group_level.id',
          'case_group_level.group_id',
        ])
        .where('userLevel.id = :caseUserLevelId', {
          caseUserLevelId,
        })
        .getOne();

      if (!userLevel) {
        throw new NotFoundException('Specified user level not found');
      }

      return plainToInstance(CaseUserLevelDto, userLevel, {
        excludeExtraneousValues: true,
      });
    } catch (error) {
      logError('Error fetching next user level in group', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to fetch next user level');
    }
  }

  async getNextUserLevelInGroup(
    queryRunnerManager: EntityManager,
    activeCaseStep: ActiveCaseStepDto,
    executeCaseStep: ExecuteCaseStepDto,
  ): Promise<CaseUserLevelDto> {
    try {
      const caseUserLevelRepository = queryRunnerManager.getRepository(
        CaseWorkflowUserLevelEntity,
      );

      if (executeCaseStep.case_user_level_id) {
        const userLevel = await caseUserLevelRepository
          .createQueryBuilder('userLevel')
          .leftJoinAndSelect('userLevel.case_group_level', 'case_group_level')
          .leftJoinAndSelect(
            'userLevel.case_user_update_case_config',
            'case_user_update_case_config',
          )
          .select([
            'userLevel.id',
            'userLevel.case_group_level_id',
            'userLevel.assigned_user_id',
            'userLevel.assigned_role',
            'case_group_level.group_id',
            'case_user_update_case_config.case_status_id',
            'case_user_update_case_config.case_sub_status_id',
          ])
          .where('userLevel.id = :caseUserLevelId', {
            caseUserLevelId: executeCaseStep.case_user_level_id,
          })
          .getOne();

        if (!userLevel) {
          throw new NotFoundException('Specified user level not found');
        }

        return plainToInstance(CaseUserLevelDto, userLevel, {
          excludeExtraneousValues: true,
        });
      }

      const currentUserLevelSequence =
        activeCaseStep.case_user_level.sequence_order;
      const caseGroupLevelId = activeCaseStep.case_group_level_id;

      const nextUserLevel = await caseUserLevelRepository
        .createQueryBuilder('userLevel')
        .leftJoinAndSelect('userLevel.case_group_level', 'case_group_level')
        .leftJoinAndSelect(
          'userLevel.case_user_update_case_config',
          'case_user_update_case_config',
        )
        .select([
          'userLevel.id',
          'userLevel.case_group_level_id',
          'userLevel.assigned_user_id',
          'userLevel.assigned_role',
          'case_group_level.group_id',
          'case_user_update_case_config.case_status_id',
          'case_user_update_case_config.case_sub_status_id',
        ])
        .where('userLevel.case_group_level_id = :caseGroupLevelId', {
          caseGroupLevelId,
        })
        .andWhere('userLevel.sequence_order > :currentSequenceOrder', {
          currentSequenceOrder: currentUserLevelSequence,
        })
        .orderBy('userLevel.sequence_order', 'ASC')
        .getOne();

      if (!nextUserLevel) {
        throw new NotFoundException(
          'No next user level found in current group',
        );
      }

      return plainToInstance(CaseUserLevelDto, nextUserLevel, {
        excludeExtraneousValues: true,
      });
    } catch (error) {
      logError('Error fetching next user level in group', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to fetch next user level');
    }
  }

  async getUserInNextGroup(
    queryRunnerManager: EntityManager,
    activeCaseStep: ActiveCaseStepDto,
    executeCaseStep: ExecuteCaseStepDto,
  ): Promise<CaseUserLevelDto[]> {
    try {
      const currentGroupLevelSequence =
        activeCaseStep.case_group_level.sequence_order;
      const caseWorflowId = activeCaseStep.case_group_level.case_workflow_id;

      const caseUserLevel = queryRunnerManager.getRepository(
        CaseWorkflowUserLevelEntity,
      );

      const nextUserLevelQuery = caseUserLevel
        .createQueryBuilder('userLevel')
        .leftJoinAndSelect('userLevel.case_group_level', 'case_group_level')
        .select([
          'userLevel.id',
          'userLevel.case_id',
          'userLevel.sequence_order',
          'userLevel.case_group_level_id',
          'userLevel.assigned_user_id',
          'userLevel.assigned_role',
          'case_group_level.id',
          'case_group_level.group_id',
          'case_group_level.sequence_order',
        ])
        .where('case_group_level.case_workflow_id = :workflowId', {
          workflowId: caseWorflowId,
        });

      if (executeCaseStep.case_group_level_ids?.length) {
        nextUserLevelQuery.andWhere(
          'case_group_level.id IN (:...caseGroupLevelIds)',
          {
            caseGroupLevelIds: executeCaseStep.case_group_level_ids,
          },
        );
      } else {
        //  Otherwise, get the next group in sequence
        nextUserLevelQuery.andWhere(
          'case_group_level.sequence_order > :currentSequence',
          {
            currentSequence: currentGroupLevelSequence,
          },
        );
      }

      if (executeCaseStep.case_user_level_ids?.length) {
        nextUserLevelQuery.andWhere('userLevel.id IN (:...caseUserLevelIds)', {
          caseUserLevelIds: executeCaseStep.case_user_level_ids,
        });
        if (executeCaseStep.case_user_level_ids?.length) {
          const limit = executeCaseStep.case_user_level_ids?.length;
          nextUserLevelQuery.limit(limit);
        } else {
          nextUserLevelQuery.limit(1);
        }
        // nextUserLevelQuery.andWhere('userLevel.id = :caseUserLevelId', {
        //   caseUserLevelId: executeCaseStep.case_user_level_id,
        // });
      } else {
        //  Otherwise, get the first user in group
        nextUserLevelQuery.orderBy('userLevel.sequence_order', 'ASC');
        if (executeCaseStep.case_group_level_ids?.length) {
          const limit = executeCaseStep.case_group_level_ids.length;
          nextUserLevelQuery.limit(limit);
        } else {
          nextUserLevelQuery.limit(1);
        }
      }

      const nextUserLevel = await nextUserLevelQuery
        .addOrderBy('case_group_level.sequence_order', 'ASC')
        .getMany();

      // this.logger.debug(
      //   'nextUserLevel',
      //   JSON.stringify(nextUserLevel, null, 2),
      // );

      if (!nextUserLevel) {
        throw new NotFoundException('No user level found in next group');
      }
      return plainToInstance(CaseUserLevelDto, nextUserLevel, {
        excludeExtraneousValues: true,
      });
    } catch (error) {
      logError(
        'Error fetching next user in next group level',
        this.logger,
        error,
      );
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to fetch next user in next group level',
          );
    }
  }

  async getPreviousUserLevelInGroup(
    queryRunnerManager: EntityManager,
    activeCaseStep: ActiveCaseStepDto,
    executeCaseStep: ExecuteCaseStepDto,
  ): Promise<CaseUserLevelDto> {
    try {
      const caseUserLevelRepository = queryRunnerManager.getRepository(
        CaseWorkflowUserLevelEntity,
      );

      if (executeCaseStep.case_user_level_id) {
        const userLevel = await caseUserLevelRepository
          .createQueryBuilder('userLevel')
          .leftJoinAndSelect('userLevel.case_group_level', 'case_group_level')
          .leftJoinAndSelect(
            'userLevel.case_user_update_case_config',
            'case_user_update_case_config',
          )
          .select([
            'userLevel.id',
            'userLevel.case_group_level_id',
            'userLevel.assigned_user_id',
            'userLevel.assigned_role',
            'case_group_level.group_id',
            'case_user_update_case_config.case_status_id',
            'case_user_update_case_config.case_sub_status_id',
          ])
          .where('userLevel.id = :caseUserLevelId', {
            caseUserLevelId: executeCaseStep.case_user_level_id,
          })
          .getOne();

        if (!userLevel) {
          throw new NotFoundException('Specified user level not found');
        }

        return plainToInstance(CaseUserLevelDto, userLevel, {
          excludeExtraneousValues: true,
        });
      }

      const currentUserLevelSequence =
        activeCaseStep.case_user_level.sequence_order;
      const caseGroupLevelId = activeCaseStep.case_group_level_id;

      const previousUserLevel = await caseUserLevelRepository
        .createQueryBuilder('userLevel')
        .leftJoinAndSelect('userLevel.case_group_level', 'case_group_level')
        .leftJoinAndSelect(
          'userLevel.case_user_update_case_config',
          'case_user_update_case_config',
        )
        .select([
          'userLevel.id',
          'userLevel.case_id',
          'userLevel.case_group_level_id',
          'userLevel.assigned_user_id',
          'userLevel.assigned_role',
          'case_group_level.group_id',
          'case_user_update_case_config.case_status_id',
          'case_user_update_case_config.case_sub_status_id',
        ])
        .where('userLevel.case_group_level_id = :caseGroupLevelId', {
          caseGroupLevelId,
        })
        .andWhere('userLevel.sequence_order < :currentSequenceOrder', {
          currentSequenceOrder: currentUserLevelSequence,
        })
        .orderBy('userLevel.sequence_order', 'DESC') // reversed
        .getOne();

      if (!previousUserLevel) {
        throw new NotFoundException(
          'No previous user level found in current group',
        );
      }

      return plainToInstance(CaseUserLevelDto, previousUserLevel, {
        excludeExtraneousValues: true,
      });
    } catch (error) {
      logError(
        'Error fetching previous user level in group',
        this.logger,
        error,
      );
      throw new InternalServerErrorException(
        'Failed to fetch previous user level',
      );
    }
  }
}
