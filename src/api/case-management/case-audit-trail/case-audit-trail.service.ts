import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { Uuid } from 'src/common/types/common.type';
import {
  ActionCategory,
  ActionType,
} from 'src/constants/enums/audit-trail.enums';
import { DataSource, EntityManager } from 'typeorm';
import { CaseAuditTrailEntity } from './entities/case-audit-trail.entity';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { CreateCaseStepLogDto } from './dto/create-case-step-log.dto';
import { validateOrReject, ValidationError } from 'class-validator';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { CaseAuditTraliListDto } from './dto/case-audit-trail-list.dto';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { applyPaginationAndColumns } from 'src/utils/offset-pagination';
import { plainToInstance } from 'class-transformer';
import { CreateGeneralCaseLogDto } from './dto/create-general-case-log.dto';
import { extractValidationMessages } from 'src/utils/helper-functions/extract-validation-message.util';

@Injectable()
export class CaseAuditTrailService {
  private readonly logger = new Logger(CaseAuditTrailService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async createCaseLog(
    queryRunnerManager: EntityManager,
    caseID: Uuid,
    performedByUserId: Uuid,
    actionCategory: ActionCategory,
    actionType: ActionType,
  ) {
    try {
      const caseAuditTrailRepository =
        queryRunnerManager.getRepository(CaseAuditTrailEntity);

      await caseAuditTrailRepository.insert({
        case_id: caseID,
        performed_by_user_id: performedByUserId,
        action_category: actionCategory,
        action_type: actionType,
      });
    } catch (error) {
      logError('Error case creation audit log', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to case creation audit log',
      );
    }
  }

  async createCaseStepLog(
    queryRunnerManager: EntityManager,
    caseStepLog: CreateCaseStepLogDto,
  ) {
    try {
      const caseAuditTrailRepository =
        queryRunnerManager.getRepository(CaseAuditTrailEntity);

      const caseStepLogInstance = plainToInstance(
        CreateCaseStepLogDto,
        caseStepLog,
      );

      await validateOrReject(caseStepLogInstance);

      await caseAuditTrailRepository.insert({
        ...caseStepLog,
      });
    } catch (error) {
      logError(
        'Error creating workflow execution audit log',
        this.logger,
        error,
      );

      if (Array.isArray(error) && error[0] instanceof ValidationError) {
        const messages = extractValidationMessages(error);
        throw new BadRequestException(
          `Validation failed: ${messages.join('; ')}`,
        );
      }

      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to create workflow execution audit log',
          );
    }
  }

  async createGeneralCaseLog(
    queryRunnerManager: EntityManager,
    caseLog: CreateGeneralCaseLogDto,
  ) {
    try {
      const caseAuditTrailRepository =
        queryRunnerManager.getRepository(CaseAuditTrailEntity);

      const caseLogInstance = plainToInstance(CreateGeneralCaseLogDto, caseLog);

      await validateOrReject(caseLogInstance);

      await caseAuditTrailRepository.insert({
        ...caseLog,
      });
    } catch (error) {
      logError('Error creating case audit log', this.logger, error);

      if (Array.isArray(error) && error[0] instanceof ValidationError) {
        const messages = extractValidationMessages(error);
        throw new BadRequestException(
          `Validation failed: ${messages.join('; ')}`,
        );
      }

      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to create audit log');
    }
  }

  async getAllCaseLogs(
    tenantConnection: DataSource,
    caseId: Uuid,
    queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<CaseAuditTraliListDto>> {
    try {
      const caseAuditTrailRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CaseAuditTrailEntity,
      );

      const query = await caseAuditTrailRepository
        .createQueryBuilder('caseAuditTrail')
        .leftJoinAndSelect('caseAuditTrail.group', 'group')
        .leftJoinAndSelect('caseAuditTrail.case_remark', 'case_remark')
        .leftJoinAndSelect('caseAuditTrail.case_status', 'case_status')
        .leftJoinAndSelect('caseAuditTrail.case_sub_status', 'case_sub_status')
        .leftJoinAndSelect(
          'caseAuditTrail.performed_by_user',
          'performed_by_user',
        )
        .leftJoinAndSelect(
          'caseAuditTrail.assigned_to_user',
          'assigned_to_user',
        )
        .select([
          'caseAuditTrail',
          'group.name',
          'case_remark.remark',
          'case_status.name',
          'case_sub_status.name',
          'performed_by_user.first_name',
          'performed_by_user.middle_name',
          'performed_by_user.last_name',
          'assigned_to_user.first_name',
          'assigned_to_user.middle_name',
          'assigned_to_user.last_name',
        ])
        .orderBy('caseAuditTrail.created_at', 'ASC')
        .where('caseAuditTrail.case_id= :id', { id: caseId });

      if (queryParam.q) {
        const searchFields = [
          'caseAuditTrail.case_id',
          'caseAuditTrail.action_category',
          'caseAuditTrail.action_type',
          'case_status.name',
          'case_sub_status.name',
          'performed_by_user.first_name',
          'performed_by_user.middle_name',
          'performed_by_user.last_name',
          'assigned_to_user.first_name',
          'assigned_to_user.middle_name',
          'assigned_to_user.last_name',
        ]; // Add all searchable string columns
        const searchQuery = searchFields
          .map((field) => `${field} ILIKE :q`)
          .join(' OR ');

        query.andWhere(`(${searchQuery})`, { q: `%${queryParam.q}%` });
      }

      const [list, metaDto] =
        await applyPaginationAndColumns<CaseAuditTrailEntity>(
          query,
          queryParam,
          'caseAuditTrail',
          {
            skipCount: false,
            takeAll: false,
          },
        );

      return new OffsetPaginatedDto(
        plainToInstance(CaseAuditTraliListDto, list, {
          excludeExtraneousValues: true,
        }),
        metaDto,
      );
    } catch (error) {
      this.logger.error('Error fetching case audit logs', error);
      throw new InternalServerErrorException(
        'Failed to retrieve case audit logs',
      );
    }
  }
}
