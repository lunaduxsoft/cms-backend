import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CaseStepStatus } from 'src/constants/enums/case-management/fraud-workflow.enums';
import { DataSource, SelectQueryBuilder } from 'typeorm';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import {
  RequestAssignmentType,
  RequestFilterType,
  RequestStatus,
  RequestTabFilter,
} from 'src/constants/enums/request-management/request.enum';
import { RequestEntity } from '../entities/request.entity';
import { RequestQueryOptionsDto } from '../dto/request-query-options.dto';
import { CaseFilterDto } from 'src/api/case-management/case/dto/case-filter.dto';
import { FilterType } from 'src/constants/enums/system.enums';

@Injectable()
export class RequestListFetchService {
  private readonly logger = new Logger(RequestListFetchService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  buildBaseRequestQuery(tenantConnection: DataSource) {
    const requestRepository = this.repositoryProvider.getRepository(
      tenantConnection,
      RequestEntity,
    );

    return requestRepository
      .createQueryBuilder('request')
      .leftJoinAndSelect('request.form_type', 'form_type')
      .leftJoinAndSelect('request.request_assignment', 'request_assignment')
      .leftJoinAndSelect('request_assignment.assigned_user', 'assigned_user')
      .leftJoin(
        'request_assignment.approval_workflow_level_snapshot',
        'approval_workflow_level_snapshot',
      )
      .leftJoin(
        'approval_workflow_level_snapshot.request_step_status',
        'request_step_status',
      )
      .leftJoinAndSelect('request.created', 'created')
      .leftJoinAndSelect('request.updated', 'updated')
      .select([
        'request.id',
        'request.request_id',
        'request.status',
        'request.created_at',
        'request.updated_at',
        'created.first_name',
        'created.middle_name',
        'created.last_name',
        'updated.first_name',
        'updated.middle_name',
        'updated.last_name',
        'form_type.id',
        'form_type.name',
        'request_assignment.id',
        'request_assignment.is_active',
        'request_assignment.request_assignment_type',
        'request_assignment.assigned_user_id',
        'assigned_user.first_name',
        'assigned_user.middle_name',
        'assigned_user.last_name',
      ])
      .orderBy('request.updated_at', 'DESC');
  }

  applyRequestTabFilter(
    query: SelectQueryBuilder<RequestEntity>,
    queryParam: RequestQueryOptionsDto,
    user: MinimalUserDto,
  ) {
    // const userRepository = this.repositoryProvider.getRepository(
    //   tenantConnection,
    //   UserEntity,
    // );

    // const permissions = await userRepository
    //   .createQueryBuilder('user')
    //   .leftJoin('user.roles', 'role')
    //   .leftJoin('role.rolePermissions', 'rolePermissions')
    //   .leftJoin('rolePermissions.permission', 'permission')
    //   .select(['permission.key AS key'])
    //   .where('user.id = :userId', { userId: user.id })
    //   .getRawMany();

    // const permissionKeys = permissions.map((p) => p.key);

    // const canSeeAll = permissionKeys?.includes(
    //   PermissionKey.CASE_MANAGEMENT_FRAUD_ALL_CASES,
    // );

    // const canSeeSelf = permissionKeys?.includes(
    //   PermissionKey.CASE_MANAGEMENT_FRAUD_SELF_CASES,
    // );

    switch (queryParam.requestTabFilter) {
      case RequestTabFilter.Submissions:
        query.where('request.created_by = :userId', { userId: user.id });
        break;

      case RequestTabFilter.Approvals:
        // if (!canSeeSelf) {
        //   throw new ForbiddenException(
        //     'You do not have access to perform this action',
        //   );
        // }
        query
          .where(
            'approval_workflow_level_snapshot.assigned_user_id = :userId',
            {
              userId: user.id,
            },
          )
          .andWhere('request.status != :requestStatus', {
            requestStatus: RequestStatus.UNSUBMITTED,
          })
          .andWhere('request.status != :requestStatus', {
            requestStatus: RequestStatus.RECALLED,
          });
        break;

      case RequestTabFilter.MyPendingApproval:
        query
          .where('request_step_status.assigned_user_id = :userId', {
            userId: user.id,
          })
          .andWhere('request_step_status.step_status = :stepStatus', {
            stepStatus: CaseStepStatus.ACTIVE,
          })
          .andWhere('request.status != :requestStatus', {
            requestStatus: RequestStatus.UNSUBMITTED,
          })
          .andWhere('request.status != :requestStatus', {
            requestStatus: RequestStatus.RECALLED,
          });
        break;

      case RequestTabFilter.AllRequests:
      default:
        // No additional filter
        break;
    }
  }

  applySearchFilter(query: SelectQueryBuilder<RequestEntity>, q?: string) {
    if (!q) return;

    const searchFields = [
      'request.request_id',
      'request.status',
      'form_type.name',
      'assigned_user.first_name',
      'assigned_user.middle_name',
      'assigned_user.last_name',
    ];

    const searchQuery = searchFields
      .map((field) =>
        field === 'request.request_id'
          ? `CAST(${field} AS TEXT) ILIKE :q`
          : `${field} ILIKE :q`,
      )
      .join(' OR ');

    query.andWhere(`(${searchQuery})`, { q: `%${q}%` });
  }

  applyDynamicFilters(
    query: SelectQueryBuilder<RequestEntity>,
    filterGroups: CaseFilterDto,
  ) {
    filterGroups.filterGroups.forEach((group, groupIndex) => {
      const groupConditions: string[] = [];
      const groupParams: Record<string, any> = {};

      group.filters.forEach((filter, filterIndex) => {
        const paramKey = `param_${groupIndex}_${filterIndex}`;
        let alias = 'request';
        let column = filter.column;
        if (
          filter.filter_type === FilterType.SUBMITTER ||
          filter.filter_type === FilterType.APPROVER
        ) {
          alias = 'request_assignment'; // Column is on assignment table
          column = 'assigned_user_id'; // Force correct column

          groupConditions.push(
            `request_assignment.request_assignment_type = '${RequestAssignmentType[filter.filter_type]}'`,
          );
        }

        let condition = '';

        switch (filter.operator) {
          case 'EQUALS':
            condition = `${alias}.${filter.column} = :${paramKey}`;
            groupParams[paramKey] = filter.value[0];
            break;
          case 'NOTEQUALS':
            condition = `${alias}.${filter.column} != :${paramKey}`;
            groupParams[paramKey] = filter.value[0];
            break;
          case 'GREATER_THAN':
            condition = `${alias}.${filter.column} > :${paramKey}`;
            groupParams[paramKey] = filter.value[0];
            break;
          case 'LESS_THAN':
            condition = `${alias}.${filter.column} < :${paramKey}`;
            groupParams[paramKey] = filter.value[0];
            break;
          case 'GREATER_THAN_OR_EQUAL':
            condition = `${alias}.${filter.column} >= :${paramKey}`;
            groupParams[paramKey] = filter.value[0];
            break;
          case 'LESS_THAN_OR_EQUAL':
            condition = `${alias}.${filter.column} <= :${paramKey}`;
            groupParams[paramKey] = filter.value[0];
            break;
          case 'BETWEEN':
            if (filter.value.length < 2) {
              throw new BadRequestException(
                'BETWEEN operator requires two values',
              );
            }
            condition = `${alias}.${filter.column} BETWEEN :${paramKey}_start AND :${paramKey}_end`;
            groupParams[`${paramKey}_start`] = filter.value[0];
            groupParams[`${paramKey}_end`] = filter.value[1];
            break;
          case 'IS_ANY_OF':
            condition = `${alias}.${filter.column} IN (:...${paramKey})`;
            groupParams[paramKey] = filter.value;
            break;
          case 'IS_NOT_ANY_OF':
            condition = `${alias}.${filter.column} NOT IN (:...${paramKey})`;
            groupParams[paramKey] = filter.value;
            break;
          default:
            throw new BadRequestException(
              `Unsupported operator: ${filter.operator}`,
            );
        }

        groupConditions.push(condition);
      });

      const groupSql = groupConditions.join(' AND ');
      if (groupIndex === 0) {
        query.where(`(${groupSql})`, groupParams);
      } else {
        query.orWhere(`(${groupSql})`, groupParams);
      }
    });
  }
}
