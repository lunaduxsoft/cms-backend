import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { CreateGeneralCaseLogDto } from 'src/api/case-management/case-audit-trail/dto/create-general-case-log.dto';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import {
  ActionCategory,
  ActionType,
} from 'src/constants/enums/audit-trail.enums';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { DataSource } from 'typeorm';
import { UpdateCaseDto } from '../dto/update-case.dto';
import { CaseEntity } from '../entities/case.entity';
import { CaseUpdatedEvent } from '../events/case-updated.event';
import { Uuid } from 'src/common/types/common.type';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { CaseAuditTrailService } from 'src/api/case-management/case-audit-trail/case-audit-trail.service';
import { CaseTatService } from 'src/api/case-management/case-tat/case-tat.service';

@Injectable()
export class CaseUpdateService {
  private readonly logger = new Logger(CaseUpdateService.name);

  constructor(
    private readonly caseAuditTrailService: CaseAuditTrailService,
    private readonly eventEmitter: EventEmitter2,
    private readonly caseTatService: CaseTatService,
  ) {}

  async updateCase(
    tenantConnection: DataSource,
    caseId: Uuid,
    updateData: UpdateCaseDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const caseRepository = queryRunner.manager.getRepository(CaseEntity);

      const { case_tat_action_date, tat_due_date, ...restUpdateData } =
        updateData;

      const caseLog: CreateGeneralCaseLogDto = {
        case_id: caseId,
        performed_by_user_id: user.id,
        action_category: ActionCategory.CASE,
        action_type: ActionType.CASE_UPDATED,
      };

      if (updateData.case_sub_status_id) {
        await this.caseTatService.setSubStatusTat(
          queryRunner.manager,
          caseId,
          updateData.case_sub_status_id,
          case_tat_action_date,
          tat_due_date,
        );

        caseLog.case_sub_status_id = updateData.case_sub_status_id;
      }

      const updateResult = await caseRepository.update(caseId, {
        ...restUpdateData,
        updated_by: user.id,
      });

      if (updateResult.affected === 0) {
        throw new NotFoundException('Case does not exist');
      }

      if (updateData.case_status_id) {
        caseLog.case_status_id = updateData.case_status_id;
      }

      if (updateData.is_active) {
        caseLog.incident_status = updateData.is_active;
      }

      await this.caseAuditTrailService.createGeneralCaseLog(
        queryRunner.manager,
        caseLog,
      );

      await queryRunner.commitTransaction();
    } catch (error) {
      logError(`Error updating case with ID ${caseId}`, this.logger, error);
      await queryRunner.rollbackTransaction();
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to update case');
    } finally {
      await queryRunner.release();
    }

    await this.eventEmitter.emitAsync(
      'case.updated',
      new CaseUpdatedEvent(tenantConnection, caseId),
    );

    return {
      message: 'Case updated successfully',
    };
  }
}
