import {
  ForbiddenException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { CaseUtilsService } from './case-utils.service';
import { plainToInstance } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { CaseAsigneeType } from 'src/constants/enums/case-management/fraud-workflow.enums';
import { CaseTabFilter } from 'src/constants/enums/case-management/fraud-case.enums';
import { PermissionKey } from 'src/constants/enums/permission.enums';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { applyPaginationAndColumns } from 'src/utils/offset-pagination';
import { DataSource } from 'typeorm';
import { CaseListDto } from '../dto/case-list-dto';
import { CaseQueryOptionsDto } from '../dto/case-query-options.dto';
import { CaseEntity } from '../entities/case.entity';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';

@Injectable()
export class CaseListService {
  private readonly logger = new Logger(CaseListService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    private readonly caseUtilsService: CaseUtilsService,
  ) {}

  async getAllCases(
    tenantConnection: DataSource,
    queryParam: CaseQueryOptionsDto,
    user: MinimalUserDto,
  ): Promise<OffsetPaginatedDto<CaseListDto>> {
    try {
      const caseRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CaseEntity,
      );

      const userRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        UserEntity,
      );

      const permissions = await userRepository
        .createQueryBuilder('user')
        .leftJoin('user.roles', 'role')
        .leftJoin('role.rolePermissions', 'rolePermissions')
        .leftJoin('rolePermissions.permission', 'permission')
        .select(['permission.key AS key'])
        .where('user.id = :userId', { userId: user.id })
        .getRawMany();

      const permissionKeys = permissions.map((p) => p.key);

      const canSeeAll = permissionKeys?.includes(
        PermissionKey.CASE_MANAGEMENT_FRAUD_ALL_CASES,
      );

      const canSeeSelf = permissionKeys?.includes(
        PermissionKey.CASE_MANAGEMENT_FRAUD_SELF_CASES,
      );

      const query = await caseRepository
        .createQueryBuilder('case')
        .leftJoinAndSelect('case.product_type', 'product_type')
        .leftJoinAndSelect(
          'case.incident_categorization',
          'incident_categorization',
        )
        .leftJoinAndSelect('case.case_status', 'case_status')
        .leftJoinAndSelect('case.case_assignment', 'case_assignment')
        .leftJoinAndSelect('case.case_user_level', 'case_user_level')
        .leftJoinAndSelect('case_assignment.assigned_user', 'assigned_user')
        .leftJoinAndSelect('case_assignment.assigned_group', 'assigned_group')
        .leftJoinAndSelect('case.created', 'created')
        .leftJoinAndSelect('case.updated', 'updated')
        .leftJoinAndSelect(
          'case_user_level.case_step_status',
          'case_step_status',
        )
        .leftJoinAndSelect(
          'case.entity_hierarchy_mapping',
          'entity_hierarchy_mapping',
        )
        .leftJoinAndSelect(
          'entity_hierarchy_mapping.level_hierarchy',
          'level_hierarchy',
        )
        .leftJoinAndSelect('entity_hierarchy_mapping.entity', 'entity')
        .select([
          'case.id',
          'case.case_id',
          'case.is_active',
          'case.created_at',
          'case.updated_at',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
          'product_type.id',
          'product_type.name',
          'incident_categorization.id',
          'incident_categorization.name',
          'case_status.id',
          'case_status.name',
          'entity_hierarchy_mapping.id',
          'level_hierarchy.name',
          'entity.name',
          'case_assignment.id',
          'case_assignment.is_active',
          'assigned_user.first_name',
          'assigned_user.middle_name',
          'assigned_user.last_name',
          'assigned_group.name',
          'case_user_level.id',
          'case_user_level.assigned_user_id',
          'case_step_status.step_status',
        ])
        .orderBy('case.created_at', 'DESC');

      switch (queryParam.caseTabFilter) {
        case CaseTabFilter.UnAssignedCases:
          const allowedGroupIds =
            await this.caseUtilsService.getAllowedGroupIds(
              tenantConnection,
              user.id,
              PermissionKey.CASE_MANAGEMENT_FRAUD_MANAGE_OWN_GROUP_UNASSIGNED_CASES,
              PermissionKey.CASE_MANAGEMENT_FRAUD_MANAGE_OTHER_GROUP_UNASSIGNED_CASES,
            );

          if (!allowedGroupIds.length) {
            query.andWhere('1=0'); // no groups → no results //pratham
          }

          const userWithGroups = await userRepository
            .createQueryBuilder('user')
            .leftJoinAndSelect('user.groups', 'groups')
            .where('user.id = :userId', { userId: user.id })
            .getOne();

          if (userWithGroups?.groups?.length) {
            allowedGroupIds.push(...userWithGroups.groups.map((g) => g.id));
          }

          query.andWhere('case.is_active =:status', {
            status: true,
          });
          query.andWhere('case_assignment.is_active =:assignmentStatus', {
            assignmentStatus: true,
          });
          query.andWhere('case_assignment.assignee_type =:assigneeType', {
            assigneeType: CaseAsigneeType.GROUP,
          });
          query.andWhere('case_assignment.assigned_user_id IS NULL');

          query.andWhere(
            'case_assignment.assigned_group_id IN (:...allowedGroupIds)',
            { allowedGroupIds },
          );
          break;

        case CaseTabFilter.AwaitingAction:
          if (!canSeeSelf) {
            throw new ForbiddenException(
              'You do not have access to perform this action',
            );
          }
          query.andWhere('case.is_active = :status', {
            status: true,
          });
          query.andWhere('case_assignment.is_active = :status', {
            status: true,
          });
          query.andWhere('case_assignment.assigned_user_id = :userId', {
            userId: user.id,
          });
          break;

        case CaseTabFilter.MyActive:
          if (!canSeeSelf) {
            throw new ForbiddenException(
              'You do not have access to perform this action',
            );
          }
          query.andWhere('case.is_active = :status', {
            status: true,
          });
          query.andWhere('case_user_level.assigned_user_id = :userId', {
            userId: user.id,
          });
          break;

        case CaseTabFilter.MyClosed:
          if (!canSeeSelf) {
            throw new ForbiddenException(
              'You do not have access to perform this action',
            );
          }
          query.andWhere('case.is_active = :status', {
            status: false,
          });
          query.andWhere('case_user_level.assigned_user_id = :userId', {
            userId: user.id,
          });
          break;

        case CaseTabFilter.AllActive:
          if (!canSeeAll) {
            throw new ForbiddenException(
              'You do not have access to perform this action',
            );
          }
          query.andWhere('case.is_active = :status', {
            status: true,
          });
          break;

        case CaseTabFilter.AllClosed:
          if (!canSeeAll) {
            throw new ForbiddenException(
              'You do not have access to perform this action',
            );
          }
          query.andWhere('case.is_active = :status', {
            status: false,
          });
          break;
        default:
          // No filter applied
          break;
      }

      if (queryParam.q) {
        const searchFields = [
          'case.case_id',
          'product_type.name',
          'level_hierarchy.name',
          'entity.name',
          'assigned_group.name',
          'assigned_user.first_name',
          'assigned_user.middle_name',
          'assigned_user.last_name',
        ]; // Add all searchable string columns
        const searchQuery = searchFields
          .map((field) => {
            if (field === 'case.case_id') {
              return `CAST(${field} AS TEXT) ILIKE :q`;
            }
            return `${field} ILIKE :q`;
          })
          .join(' OR ');

        query.andWhere(`(${searchQuery})`, { q: `%${queryParam.q}%` });
      }

      const [caseList, metaDto] = await applyPaginationAndColumns<CaseEntity>(
        query,
        queryParam,
        'case',
        {
          skipCount: false,
          takeAll: false,
        },
      );

      for (const caseEntity of caseList) {
        caseEntity.case_assignment = caseEntity.case_assignment.filter(
          (assignment) => assignment.is_active,
        );
      }

      return new OffsetPaginatedDto(
        plainToInstance(CaseListDto, caseList, {
          excludeExtraneousValues: true,
        }),
        metaDto,
      );
    } catch (error) {
      logError('Error fetching records', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to retrieve records');
    }
  }
}
