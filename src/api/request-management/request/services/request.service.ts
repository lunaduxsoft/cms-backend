import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { Uuid } from 'src/common/types/common.type';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { DataSource } from 'typeorm';
import { RequestEntity } from '../entities/request.entity';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { plainToInstance } from 'class-transformer';
import { RequestDto } from '../dto/request.dto';
import {
  RequestDocumentType,
  RequestStatus,
  RequestTabFilter,
} from 'src/constants/enums/request-management/request.enum';
import { UpdateStatusDto } from '../dto/update-status.dto';
import { RequestDocumentService } from '../../request-document/services/request-document.service';
import { UploadRequestDocumentDto } from '../../request-document/dto/upload-request-document.dto';
@Injectable()
export class RequestService {
  private readonly logger = new Logger(RequestService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    private readonly requestDocumentService: RequestDocumentService,
  ) {}

  async getRequestById(
    tenantConnection: DataSource,
    requestId: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const requestRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        RequestEntity,
      );

      const requestData = await requestRepository
        .createQueryBuilder('request')
        .leftJoinAndSelect('request.form_type', 'form_type')
        .leftJoinAndSelect('request.form_submission', 'form_submission')
        .leftJoinAndSelect(
          'request.request_assignment',
          'request_assignment',
          'request_assignment.is_active = :isActive',
          { isActive: true },
        )
        .leftJoinAndSelect('request_assignment.assigned_user', 'assigned_user')
        .leftJoinAndSelect('request.created', 'created')
        .leftJoinAndSelect('request.updated', 'updated')
        .select([
          'request.id',
          'request.request_id',
          'request.status',
          'request.created_at',
          'request.updated_at',
          'form_type.id',
          'form_type.name',
          'form_submission.id',
          'request_assignment.id',
          'request_assignment.assigned_user_id',
          'assigned_user.first_name',
          'assigned_user.middle_name',
          'assigned_user.last_name',
          'created.id',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
        ])
        .where('request.id = :requestId', { requestId })
        .getOne();

      return {
        data: plainToInstance(RequestDto, requestData, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      logError(
        `Error fetching Request with ID ${requestId}`,
        this.logger,
        error,
      );
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to fetch Request');
    }
  }

  private createBaseRequestQuery(requestRepository) {
    return requestRepository
      .createQueryBuilder('request')
      .leftJoin('request.request_assignment', 'request_assignment')
      .leftJoin(
        'request_assignment.approval_workflow_level_snapshot',
        'approval_workflow_level_snapshot',
      );
  }

  async getRequestsCount(tenantConnection: DataSource, user: MinimalUserDto) {
    try {
      const requestRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        RequestEntity,
      );

      const [submissions, approvals, allRequests] = await Promise.all([
        // Submissions
        this.createBaseRequestQuery(requestRepository)
          .where('request.created_by = :userId', {
            userId: user.id,
          })
          .getCount(),

        // Approvals
        this.createBaseRequestQuery(requestRepository)
          .where(
            'approval_workflow_level_snapshot.assigned_user_id = :userId',
            {
              userId: user.id,
            },
          )
          .getCount(),

        // AllRequests
        this.createBaseRequestQuery(requestRepository).getCount(),
      ]);

      return {
        data: {
          [RequestTabFilter.Submissions]: submissions,
          [RequestTabFilter.Approvals]: approvals,
          [RequestTabFilter.AllRequests]: allRequests,
        },
      };
    } catch (error) {
      logError('Error fetching filtered request count', this.logger, error);
      throw new InternalServerErrorException('Failed to fetched request count');
    }
  }

  async updateRequestStatus(
    tenantConnection: DataSource,
    updateStatus: UpdateStatusDto,
    attachments: Express.Multer.File[] = [],
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const requestRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        RequestEntity,
      );

      const requestDetail = await requestRepository.findOne({
        where: { id: updateStatus.request_id },
        select: ['status'],
      });

      const alowedStatuses = [
        RequestStatus.APPROVED,
        RequestStatus.COMPLETED_NOT_MANUFACTURE,
        RequestStatus.COMPLETED,
      ];

      if (!alowedStatuses.includes(requestDetail.status)) {
        throw new BadRequestException(
          'Request Status cannot be updated until its approved',
        );
      }

      const result = await requestRepository.update(updateStatus.request_id, {
        status: updateStatus.status,
      });

      if (result.affected === 0) {
        throw new InternalServerErrorException('Request Status not updated');
      }

      if (attachments.length > 0) {
        const requestDocumentDetails: UploadRequestDocumentDto = {
          request_id: updateStatus.request_id,
          request_document_type: RequestDocumentType.FINALISED,
        };

        await this.requestDocumentService.uploadDocuments(
          queryRunner.manager,
          attachments,
          requestDocumentDetails,
          user,
        );
      }

      await queryRunner.commitTransaction();

      return {
        message: 'Request status updated successfully',
      };
    } catch (error) {
      logError('Error updating request ', this.logger, error);
      await queryRunner.rollbackTransaction();
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to update request');
    } finally {
      await queryRunner.release();
    }
  }
}
