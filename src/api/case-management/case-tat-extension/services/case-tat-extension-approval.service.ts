import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { CaseTatExtensionUtilsService } from './case-tat-extenstion-utils.service';
import { TatApprovalStatus } from 'src/constants/enums/case-management/tat.enums';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { DataSource } from 'typeorm';
import { ApproveTatExtensionRequestDto } from '../dto/approve-tat-extension-request.dto';
import { CaseTatExtensionApprovalEntity } from '../entities/case-tat-extension-approval.entity';
import { Uuid } from 'src/common/types/common.type';
import { plainToInstance } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { applyPaginationAndColumns } from 'src/utils/offset-pagination';
import { TatExtensionApprovalsList } from '../dto/tat-extension-approvals-list.dto';
import { TatExtensionQueryParamsDto } from '../dto/tat-extension-query-params.dto';
import { CreateGeneralCaseLogDto } from 'src/api/case-management/case-audit-trail/dto/create-general-case-log.dto';
import {
  ActionCategory,
  ActionType,
} from 'src/constants/enums/audit-trail.enums';
import { CaseAuditTrailService } from 'src/api/case-management/case-audit-trail/case-audit-trail.service';

@Injectable()
export class CaseTatExtensionApprovalService {
  private readonly logger = new Logger(CaseTatExtensionApprovalService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    private readonly caseAuditTrailService: CaseAuditTrailService,
    // private readonly systemNotificationService: SystemNotificationService,
    private readonly caseTatExtensionUtilsService: CaseTatExtensionUtilsService,
  ) {}

  async approveTatExtensionRequest(
    tenantConnection: DataSource,
    tatExtensionId: Uuid,
    approveData: ApproveTatExtensionRequestDto,
    user: MinimalUserDto,
  ) {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const tatExtensionApprovalRepository = queryRunner.manager.getRepository(
        CaseTatExtensionApprovalEntity,
      );

      await await tatExtensionApprovalRepository.update(tatExtensionId, {
        ...approveData,
        approved_at: () => 'CURRENT_TIMESTAMP',
      });

      const tatRequest = await tatExtensionApprovalRepository
        .createQueryBuilder('extensionApproval')
        .leftJoinAndSelect(
          'extensionApproval.tat_extension_request',
          'tat_extension_request',
        )
        .leftJoinAndSelect(
          'tat_extension_request.case_sub_status_tat_tracker',
          'case_sub_status_tat_tracker',
        )
        .leftJoinAndSelect(
          'tat_extension_request.case_user_tat',
          'case_user_tat',
        )
        .select([
          'extensionApproval.id',
          'tat_extension_request.tat_type',
          'tat_extension_request.case_id',
          'tat_extension_request.requested_from_user_id',
          'tat_extension_request.tat_extension_days',
          'tat_extension_request.case_sub_status_tat_tracker_id',
          'tat_extension_request.case_user_tat_id',
          'case_sub_status_tat_tracker.tat_due_date',
          'case_user_tat.tat_due_date',
        ])
        .where('extensionApproval.id = :tatExtensionId', { tatExtensionId })
        .getOne();

      if (!tatRequest) {
        throw new NotFoundException('No Tat Extension Request Found');
      }

      this.logger.debug('tatRequest : ', JSON.stringify(tatRequest, null, 2));

      if (approveData.status === TatApprovalStatus.APPROVED) {
        await this.caseTatExtensionUtilsService.evaluateTatExtension(
          queryRunner.manager,
          tatRequest,
        );
      }

      const caseLog: CreateGeneralCaseLogDto = {
        case_id: tatRequest.tat_extension_request.case_id,
        performed_by_user_id: user.id,
        assigned_to_user_id:
          tatRequest.tat_extension_request.requested_from_user_id,
        action_category: ActionCategory.CASE,
        action_type:
          approveData.status === TatApprovalStatus.APPROVED
            ? ActionType.CASE_TAT_EXTENSION_APPROVED
            : ActionType.CASE_TAT_EXTENSION_REJECTED,
        remarks: approveData.approver_remark,
      };

      await this.caseAuditTrailService.createGeneralCaseLog(
        queryRunner.manager,
        caseLog,
      );

      await queryRunner.commitTransaction();
      return {
        message: 'Tat Extension Request updated!',
      };
    } catch (error) {
      logError('Error updating Tat Extension Request', this.logger, error);
      await queryRunner.rollbackTransaction();

      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to update Tat Extension Request',
          );
    } finally {
      await queryRunner.release();
    }
  }

  async getCaseTatExtensionApprovals(
    tenantConnection: DataSource,
    queryParam: TatExtensionQueryParamsDto,
    user: MinimalUserDto,
  ): Promise<OffsetPaginatedDto<TatExtensionApprovalsList>> {
    try {
      const tatExtensionApprovalRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          CaseTatExtensionApprovalEntity,
        );

      const query = await tatExtensionApprovalRepository
        .createQueryBuilder('extensionApproval')
        .leftJoinAndSelect(
          'extensionApproval.tat_extension_request',
          'tat_extension_request',
        )
        .leftJoinAndSelect('tat_extension_request.case', 'case')
        .leftJoinAndSelect(
          'tat_extension_request.requested_from_user',
          'requested_from_user',
        )
        .select([
          'extensionApproval.id',
          'extensionApproval.status',
          'extensionApproval.approver_remark',
          'extensionApproval.approved_at',
          'tat_extension_request.id',
          'tat_extension_request.tat_type',
          'tat_extension_request.tat_extension_days',
          'tat_extension_request.requester_remark',
          'tat_extension_request.requested_at',
          'case.case_id',
          'requested_from_user.first_name',
          'requested_from_user.middle_name',
          'requested_from_user.last_name',
        ])
        .orderBy('tat_extension_request.requested_at', 'DESC');

      if (queryParam.filter !== 'all') {
        query.andWhere('extensionApproval.approver_user_id = :userId', {
          userId: user.id,
        });
      }

      if (queryParam.caseId) {
        query.andWhere('tat_extension_request.case_id = :caseId', {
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
          'tat_extension_request.requested_at',
          'requested_from_user.first_name',
          'requested_from_user.middle_name',
          'requested_from_user.last_name',
          'extensionApproval.approver_remark',
          'tat_extension_request.requester_remark',
        ]; // Add all searchable string columns
        const searchQuery = searchFields
          .map((field) => `${field} ILIKE :q`)
          .join(' OR ');

        query.andWhere(`(${searchQuery})`, { q: `%${queryParam.q}%` });
      }
      const [list, metaDto] =
        await applyPaginationAndColumns<CaseTatExtensionApprovalEntity>(
          query,
          queryParam,
          'extensionApproval',
          {
            skipCount: false,
            takeAll: false,
          },
        );

      return new OffsetPaginatedDto(
        plainToInstance(TatExtensionApprovalsList, list, {
          excludeExtraneousValues: true,
        }),
        metaDto,
      );
    } catch (error) {
      logError('Error fecthing Tat Extension Approvals', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to fetch Tat Extension Approvals',
      );
    }
  }
}
