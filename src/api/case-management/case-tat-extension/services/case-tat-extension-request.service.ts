import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { DataSource } from 'typeorm';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { CaseTatExtensionRequestEntity } from '../entities/case-tat-extension-request.entity';
import { CreateTatExtensionRequestDto } from '../dto/create-tat-extension-request.dto';
import { CaseTatExtensionApprovalEntity } from '../entities/case-tat-extension-approval.entity';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { applyPaginationAndColumns } from 'src/utils/offset-pagination';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { plainToInstance } from 'class-transformer';
import { TatExtensionRequestList } from '../dto/tat-extension-requests-list.dto';
import { CaseAuditTrailService } from 'src/api/case-management/case-audit-trail/case-audit-trail.service';
import { CreateGeneralCaseLogDto } from 'src/api/case-management/case-audit-trail/dto/create-general-case-log.dto';
import {
  ActionCategory,
  ActionType,
} from 'src/constants/enums/audit-trail.enums';
import { Uuid } from 'src/common/types/common.type';
import { TatExtensionQueryParamsDto } from '../dto/tat-extension-query-params.dto';
import { TatApprovalStatus } from 'src/constants/enums/case-management/tat.enums';
import { RbacService } from 'src/api/rbac/rbac.service';
import { PermissionKey } from 'src/constants/enums/permission.enums';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';

@Injectable()
export class CaseTatExtensionRequestService {
  private readonly logger = new Logger(CaseTatExtensionRequestService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    private readonly caseAuditTrailService: CaseAuditTrailService,
    private readonly rbacService: RbacService,
    // private readonly systemNotificationService: SystemNotificationService,
  ) {}

  async createTatExtensionRequest(
    tenantConnection: DataSource,
    createData: CreateTatExtensionRequestDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const tatExtensionRequestRepository = queryRunner.manager.getRepository(
        CaseTatExtensionRequestEntity,
      );

      const tatExtensionApprovalRepository = queryRunner.manager.getRepository(
        CaseTatExtensionApprovalEntity,
      );

      const requestResult = await tatExtensionRequestRepository.insert({
        tat_type: createData.tat_type,
        case_id: createData.case_id,
        tat_extension_days: createData.tat_extension_days,
        requester_remark: createData.requester_remark,
        case_sub_status_tat_tracker_id:
          createData.case_sub_status_tat_tracker_id ?? null,
        case_user_tat_id: createData.case_user_tat_id ?? null,
        requested_from_user_id: user.id,
      });

      await tatExtensionApprovalRepository.insert({
        tat_extension_request_id: requestResult.identifiers[0].id,
        approver_user_id: createData.approver_user_id,
      });

      const caseLog: CreateGeneralCaseLogDto = {
        case_id: createData.case_id,
        performed_by_user_id: user.id,
        assigned_to_user_id: createData.approver_user_id,
        action_category: ActionCategory.CASE,
        action_type: ActionType.CASE_TAT_EXTENSION_REQUESTED,
        remarks: createData.requester_remark,
      };

      await this.caseAuditTrailService.createGeneralCaseLog(
        queryRunner.manager,
        caseLog,
      );
      // await this.systemNotificationService.createSystemNotification();

      await queryRunner.commitTransaction();

      return {
        message: 'Tat Extension Request created successfully',
      };
    } catch (error) {
      logError('Error creating Tat Extension Request', this.logger, error);
      await queryRunner.rollbackTransaction();

      throw new InternalServerErrorException(
        'Failed to create Tat Extension Request',
      );
    } finally {
      await queryRunner.release();
    }
  }

  async getTatExtensionRequests(
    tenantConnection: DataSource,
    queryParam: TatExtensionQueryParamsDto,
    user: MinimalUserDto,
  ): Promise<OffsetPaginatedDto<TatExtensionRequestList>> {
    try {
      const tatExtensionRequestRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          CaseTatExtensionRequestEntity,
        );

      const query = await tatExtensionRequestRepository
        .createQueryBuilder('extensionRequest')
        .leftJoinAndSelect(
          'extensionRequest.tat_extension_approval',
          'tat_extension_approval',
        )
        .leftJoinAndSelect('extensionRequest.case', 'case')
        .leftJoinAndSelect(
          'extensionRequest.requested_from_user',
          'requested_from_user',
        )
        .leftJoinAndSelect(
          'tat_extension_approval.approver_user',
          'approver_user',
        )
        .select([
          'extensionRequest.id',
          'extensionRequest.tat_type',
          'extensionRequest.tat_extension_days',
          'extensionRequest.requester_remark',
          'extensionRequest.requested_at',
          'case.case_id',
          'tat_extension_approval.id',
          'tat_extension_approval.approver_user_id',
          'tat_extension_approval.status',
          'tat_extension_approval.approver_remark',
          'tat_extension_approval.approved_at',
          'requested_from_user.first_name',
          'requested_from_user.middle_name',
          'requested_from_user.last_name',
          'approver_user.first_name',
          'approver_user.middle_name',
          'approver_user.last_name',
        ])
        .orderBy('extensionRequest.requested_at', 'DESC');

      if (queryParam.filter !== 'all') {
        query.orWhere('extensionRequest.requested_from_user_id = :userId', {
          userId: user.id,
        });
        query.orWhere('tat_extension_approval.approver_user_id = :userId', {
          userId: user.id,
        });
      }

      if (queryParam.caseId) {
        query.andWhere('extensionRequest.case_id = :caseId', {
          caseId: queryParam.caseId,
        });
      }

      if (queryParam.filter == 'reminders') {
        query.andWhere('extensionApproval.status = :status', {
          status: TatApprovalStatus.PENDING,
        });
      }

      if (queryParam.q) {
        const searchFields = [
          'case.case_id',
          'extensionRequest.requested_at',
          'requested_from_user.first_name',
          'requested_from_user.middle_name',
          'requested_from_user.last_name',
          'approver_user.first_name',
          'approver_user.middle_name',
          'approver_user.last_name',
        ]; // Add all searchable string columns
        const searchQuery = searchFields
          .map((field) => `${field} ILIKE :q`)
          .join(' OR ');

        query.andWhere(`(${searchQuery})`, { q: `%${queryParam.q}%` });
      }

      const [list, metaDto] =
        await applyPaginationAndColumns<CaseTatExtensionRequestEntity>(
          query,
          queryParam,
          'extensionRequest',
          {
            skipCount: false,
            takeAll: false,
          },
        );

      const canApproveTat = await this.rbacService.userHasPermissions(
        tenantConnection,
        user.id,
        [
          PermissionKey.CASE_MANAGEMENT_FRAUD_MANAGE_APPROVE_TAT_EXTENSION_REQUEST,
        ],
      );

      const updatedList = list.map((list) => ({
        ...list,
        is_approver:
          canApproveTat ||
          list.tat_extension_approval?.some(
            (approval) => approval.approver_user_id === user.id,
          ),
      }));

      return new OffsetPaginatedDto(
        plainToInstance(TatExtensionRequestList, updatedList, {
          excludeExtraneousValues: true,
        }),
        metaDto,
      );
    } catch (error) {
      logError('Error fecthing Tat Extension Requests', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to fetch Tat Extension Requests',
      );
    }
  }
}
