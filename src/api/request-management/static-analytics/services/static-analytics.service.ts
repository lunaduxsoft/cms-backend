import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { DataSource } from 'typeorm';
import {
  RequestAssignmentType,
  RequestStatus,
} from 'src/constants/enums/request-management/request.enum';
import { RequestEntity } from '../../request/entities/request.entity';
import { StaticAnalyticsQueryOptionsDto } from '../dto/static-analytics-query-params.dto';
import { CaseStepStatus } from 'src/constants/enums/case-management/fraud-workflow.enums';

@Injectable()
export class RequestStaticAnalyticsService {
  private readonly logger = new Logger(RequestStaticAnalyticsService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async unsubmitted(
    tenantConnection: DataSource,
    queryParam: StaticAnalyticsQueryOptionsDto,
  ): Promise<CommonResponseDto> {
    try {
      const requestRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        RequestEntity,
      );

      const query = await requestRepository
        .createQueryBuilder('request')
        .where('request.status = :status', {
          status: RequestStatus.UNSUBMITTED,
        });

      if (queryParam.userId) {
        query.where('request.created_by = :userId', {
          userId: queryParam.userId,
        });
      }

      if (queryParam.fromDate) {
        query.andWhere('request.created_at >= :fromDate', {
          fromDate: queryParam.fromDate,
        });
      }
      if (queryParam.toDate) {
        query.andWhere('request.created_at <= :toDate', {
          toDate: queryParam.toDate,
        });
      }

      const requests = await query.getCount();

      return {
        data: requests,
      };
    } catch (error) {
      logError('Error fetching Unsubmitted Requests Count', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to fetch Unsubmitted Requests Count',
      );
    }
  }

  async awaitingApproval(
    tenantConnection: DataSource,
    queryParam: StaticAnalyticsQueryOptionsDto,
  ): Promise<CommonResponseDto> {
    try {
      const requestRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        RequestEntity,
      );

      const query = await requestRepository
        .createQueryBuilder('request')
        .leftJoinAndSelect(
          'request.request_assignment',
          'request_assignment',
          'request_assignment.is_active = :isActive',
          { isActive: true },
        )
        .where('request.status = :status', {
          status: RequestStatus.AWAITING_APPROVAL,
        });

      if (queryParam.userId) {
        query
          .andWhere('request_assignment.assigned_user_id = :userId', {
            userId: queryParam.userId,
          })
          .andWhere(
            'request_assignment.request_assignment_type = :assignmentType',
            {
              assignmentType: RequestAssignmentType.SUBMITTER,
            },
          );
      }

      if (queryParam.fromDate) {
        query.andWhere('request.created_at >= :fromDate', {
          fromDate: queryParam.fromDate,
        });
      }
      if (queryParam.toDate) {
        query.andWhere('request.created_at <= :toDate', {
          toDate: queryParam.toDate,
        });
      }

      const requests = await query.getCount();
      return {
        data: requests,
      };
    } catch (error) {
      logError(
        'Error fetching Awaiting Approval Requests Count',
        this.logger,
        error,
      );
      throw new InternalServerErrorException(
        'Failed to fetch Awaiting Approval Requests Count',
      );
    }
  }

  async pendingMyApproval(
    tenantConnection: DataSource,
    queryParam: StaticAnalyticsQueryOptionsDto,
  ): Promise<CommonResponseDto> {
    try {
      const requestRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        RequestEntity,
      );

      const query = await requestRepository
        .createQueryBuilder('request')
        .leftJoinAndSelect(
          'request.request_assignment',
          'request_assignment',
          'request_assignment.is_active = :isActive',
          { isActive: true },
        )
        .leftJoin(
          'request_assignment.approval_workflow_level_snapshot',
          'approval_workflow_level_snapshot',
        )
        .leftJoin(
          'approval_workflow_level_snapshot.request_step_status',
          'request_step_status',
        )
        .where('request.status = :status', {
          status: RequestStatus.AWAITING_APPROVAL,
        });

      if (queryParam.userId) {
        query
          .where('request_step_status.assigned_user_id = :userId', {
            userId: queryParam.userId,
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
      }

      if (queryParam.fromDate) {
        query.andWhere('request.created_at >= :fromDate', {
          fromDate: queryParam.fromDate,
        });
      }
      if (queryParam.toDate) {
        query.andWhere('request.created_at <= :toDate', {
          toDate: queryParam.toDate,
        });
      }

      const requests = await query.getCount();
      return {
        data: requests,
      };
    } catch (error) {
      logError(
        'Error fetching Pending My Approval Requests Count',
        this.logger,
        error,
      );
      throw new InternalServerErrorException(
        'Failed to fetch Pending My Approval Requests Count',
      );
    }
  }

  async approved(
    tenantConnection: DataSource,
    queryParam: StaticAnalyticsQueryOptionsDto,
  ): Promise<CommonResponseDto> {
    try {
      const requestRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        RequestEntity,
      );

      const query = await requestRepository
        .createQueryBuilder('request')
        .leftJoinAndSelect(
          'request.request_assignment',
          'request_assignment',
          'request_assignment.is_active = :isActive',
          { isActive: true },
        )
        .where('request.status = :status', {
          status: RequestStatus.APPROVED,
        });

      if (queryParam.userId) {
        query
          .andWhere('request_assignment.assigned_user_id = :userId', {
            userId: queryParam.userId,
          })
          .andWhere(
            'request_assignment.request_assignment_type = :assignmentType',
            {
              assignmentType: RequestAssignmentType.SUBMITTER,
            },
          );
      }

      if (queryParam.fromDate) {
        query.andWhere('request.created_at >= :fromDate', {
          fromDate: queryParam.fromDate,
        });
      }
      if (queryParam.toDate) {
        query.andWhere('request.created_at <= :toDate', {
          toDate: queryParam.toDate,
        });
      }

      const requests = await query.getCount();
      return {
        data: requests,
      };
    } catch (error) {
      logError('Error fetching Approved Requests Count', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to fetch Approved Requests Count',
      );
    }
  }

  async formTypeBreakup(
    tenantConnection: DataSource,
    queryParam: StaticAnalyticsQueryOptionsDto,
  ): Promise<CommonResponseDto> {
    try {
      const requestRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        RequestEntity,
      );

      const query = await requestRepository
        .createQueryBuilder('request')
        .leftJoinAndSelect(
          'request.request_assignment',
          'request_assignment',
          'request_assignment.is_active = :isActive',
          { isActive: true },
        )
        .leftJoinAndSelect('request.form_type', 'form_type')
        .select('COUNT(*)', 'count')
        .addSelect('form_type.name', 'label')
        .groupBy('form_type.name');

      if (queryParam.userId) {
        query
          .andWhere('request_assignment.assigned_user_id = :userId', {
            userId: queryParam.userId,
          })
          .andWhere(
            'request_assignment.request_assignment_type = :assignmentType',
            {
              assignmentType: RequestAssignmentType.SUBMITTER,
            },
          );
      }

      if (queryParam.fromDate) {
        query.andWhere('request.created_at >= :fromDate', {
          fromDate: queryParam.fromDate,
        });
      }
      if (queryParam.toDate) {
        query.andWhere('request.created_at <= :toDate', {
          toDate: queryParam.toDate,
        });
      }

      const requests = await query.getRawMany();

      return {
        data: requests,
      };
    } catch (error) {
      logError('Error fetching Request Type Breakup', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to fetch Request Type Breakup',
      );
    }
  }

  async statusWiseBreakup(
    tenantConnection: DataSource,
    queryParam: StaticAnalyticsQueryOptionsDto,
  ): Promise<CommonResponseDto> {
    try {
      const requestRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        RequestEntity,
      );

      const query = await requestRepository
        .createQueryBuilder('request')
        .leftJoinAndSelect(
          'request.request_assignment',
          'request_assignment',
          'request_assignment.is_active = :isActive',
          { isActive: true },
        )
        .select('COUNT(*)', 'count')
        .addSelect('request.status', 'label')
        .groupBy('request.status');

      if (queryParam.userId) {
        query
          .andWhere('request_assignment.assigned_user_id = :userId', {
            userId: queryParam.userId,
          })
          .andWhere(
            'request_assignment.request_assignment_type = :assignmentType',
            {
              assignmentType: RequestAssignmentType.SUBMITTER,
            },
          );
      }

      if (queryParam.fromDate) {
        query.andWhere('request.created_at >= :fromDate', {
          fromDate: queryParam.fromDate,
        });
      }
      if (queryParam.toDate) {
        query.andWhere('request.created_at <= :toDate', {
          toDate: queryParam.toDate,
        });
      }

      const requests = await query.getRawMany();

      return {
        data: requests,
      };
    } catch (error) {
      logError('Error fetching Request Type Breakup', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to fetch Request Type Breakup',
      );
    }
  }
}
