import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { DataSource } from 'typeorm';
import { CaseEntity } from '../entities/case.entity';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { plainToInstance } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';
import { CaseDetailLoaderService } from './loader-service/case-detail-loader.service';
import { CaseDto } from '../dto/case.dto';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CaseDropdownDto } from '../dto/case-dropdown.dto';
import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { PermissionKey } from 'src/constants/enums/permission.enums';
import { CaseTabFilter } from 'src/constants/enums/case-management/fraud-case.enums';
import { CaseUtilsService } from './case-utils.service';
import { CaseAsigneeType } from 'src/constants/enums/case-management/fraud-workflow.enums';
import { CaseAssignmentDto } from '../dto/case-assignment.dto';
import { CaseAssignmentEntity } from '../entities/case-assignment.entity';

@Injectable()
export class CaseService {
  private readonly logger = new Logger(CaseService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    private readonly caseDetailLoaderService: CaseDetailLoaderService,
    private readonly caseUtilsService: CaseUtilsService,
  ) {}

  async getCaseById(
    tenantConnection: DataSource,
    caseId: Uuid,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const caseData = await this.caseDetailLoaderService.loadCaseById(
        tenantConnection,
        caseId,
        user.id,
      );

      return {
        data: plainToInstance(CaseDto, caseData, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      logError(`Error fetching Case with ID ${caseId}`, this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to fetch Case');
    }
  }

  private createBaseCaseQuery(caseRepository) {
    return caseRepository
      .createQueryBuilder('case')
      .leftJoin('case.case_assignment', 'case_assignment')
      .leftJoin('case.case_user_level', 'case_user_level')
      .leftJoin('case_user_level.case_step_status', 'case_step_status');
  }

  async getCasesCount(tenantConnection: DataSource, user: MinimalUserDto) {
    try {
      const caseRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CaseEntity,
      );

      const userRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        UserEntity,
      );

      const allowedGroupIds = await this.caseUtilsService.getAllowedGroupIds(
        tenantConnection,
        user.id,
        PermissionKey.CASE_MANAGEMENT_FRAUD_MANAGE_OWN_GROUP_UNASSIGNED_CASES,
        PermissionKey.CASE_MANAGEMENT_FRAUD_MANAGE_OTHER_GROUP_UNASSIGNED_CASES,
      );

      if (allowedGroupIds?.length) {
        const userWithGroups = await userRepository
          .createQueryBuilder('user')
          .leftJoinAndSelect('user.groups', 'groups')
          .where('user.id = :userId', { userId: user.id })
          .getOne();

        allowedGroupIds.push(...userWithGroups.groups.map((g) => g.id));
      }

      const [
        awaitingActionCount,
        myActiveCount,
        myClosedCount,
        allActiveCount,
        allClosedCount,
        unAssignedCount,
      ] = await Promise.all([
        // AwaitingAction
        this.createBaseCaseQuery(caseRepository)
          .where('case.is_active = :active', { active: true })
          .andWhere('case_assignment.is_active = :active', { active: true })
          .andWhere('case_assignment.assigned_user_id = :userId', {
            userId: user.id,
          })
          .getCount(),

        // MyActive
        this.createBaseCaseQuery(caseRepository)
          .where('case.is_active = :active', { active: true })
          .andWhere('case_user_level.assigned_user_id = :userId', {
            userId: user.id,
          })
          .getCount(),

        // MyClosed
        this.createBaseCaseQuery(caseRepository)
          .where('case.is_active = :active', { active: false })
          .andWhere('case_user_level.assigned_user_id = :userId', {
            userId: user.id,
          })
          .getCount(),

        // AllActive
        this.createBaseCaseQuery(caseRepository)
          .where('case.is_active = :active', { active: true })
          .getCount(),

        // AllClosed
        this.createBaseCaseQuery(caseRepository)
          .where('case.is_active = :active', { active: false })
          .getCount(),

        //UnAssigned
        allowedGroupIds?.length
          ? this.createBaseCaseQuery(caseRepository)
              .where('case.is_active = :active', { active: true })
              .andWhere('case_assignment.is_active = :assignmentActive', {
                assignmentActive: true,
              })
              .andWhere('case_assignment.assignee_type = :assigneeType', {
                assigneeType: CaseAsigneeType.GROUP,
              })
              .andWhere('case_assignment.assigned_user_id IS NULL')
              .andWhere(
                'case_assignment.assigned_group_id IN (:...allowedGroupIds)',
                { allowedGroupIds },
              )
              .getCount()
          : 0,
      ]);

      return {
        data: {
          [CaseTabFilter.AwaitingAction]: awaitingActionCount,
          [CaseTabFilter.MyActive]: myActiveCount,
          [CaseTabFilter.MyClosed]: myClosedCount,
          [CaseTabFilter.AllActive]: allActiveCount,
          [CaseTabFilter.AllClosed]: allClosedCount,
          [CaseTabFilter.UnAssignedCases]: unAssignedCount,
        },
      };
    } catch (error) {
      logError('Error fetching filtered case count', this.logger, error);
      throw new InternalServerErrorException('Failed to fetched case count');
    }
  }

  async getCaseAssignments(
    tenantConnection: DataSource,
    caseId: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const caseAssignmentRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CaseAssignmentEntity,
      );

      const caseAssignments = await caseAssignmentRepository
        .createQueryBuilder('caseAssignment')
        .leftJoinAndSelect('caseAssignment.assigned_user', 'assigned_user')
        .leftJoinAndSelect('caseAssignment.assigned_group', 'assigned_group')
        .select([
          'caseAssignment.id',
          'assigned_user.first_name',
          'assigned_user.middle_name',
          'assigned_user.last_name',
          'assigned_group.name',
        ])
        .where('caseAssignment.case_id =:caseId', { caseId })
        .andWhere('caseAssignment.is_active =:status', {
          status: true,
        })
        .orderBy('caseAssignment.created_at', 'DESC')
        .getMany();

      return {
        data: plainToInstance(CaseAssignmentDto, caseAssignments),
      };
    } catch (error) {
      logError('Error fetching case assginment', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to fetched case assginment',
      );
    }
  }

  async getCaseOptionsList(
    tenantConnection: DataSource,
  ): Promise<CommonResponseDto> {
    try {
      const caseRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CaseEntity,
      );

      const cases = await caseRepository
        .createQueryBuilder('cases')
        .select(['cases.id', 'cases.case_id', 'cases.created_at'])
        .orderBy('cases.created_at', 'DESC')
        .getMany();

      return {
        data: plainToInstance(CaseDropdownDto, cases, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      logError('Error fetching cases', this.logger, error);
      throw new InternalServerErrorException('Failed to fetched cases');
    }
  }
}
