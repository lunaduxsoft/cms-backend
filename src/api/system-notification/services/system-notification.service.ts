import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { DataSource, EntityManager, In } from 'typeorm';
import { CreateSystemNotificationDto } from '../dto/create-system-notification.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { SystemNotificationEntity } from '../entities/system-notification.entity';
import { SystemNotificationRecepientEntity } from '../entities/system-notification-receipent.entity';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { applyPaginationAndColumns } from 'src/utils/offset-pagination';
import { plainToInstance } from 'class-transformer';
import { SystemNotificationListDto } from '../dto/system-notification-list.dto';
import { Uuid } from 'src/common/types/common.type';
import { UpdateSystemNotificationRecepientsDto } from '../dto/update-system-notification-recepients.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';

@Injectable()
export class SystemNotificationService {
  private readonly logger = new Logger(SystemNotificationService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async createSystemNotification(
    createData: CreateSystemNotificationDto,
    tenantConnection?: DataSource | null,
    querRunnerManager?: EntityManager | null,
  ) {
    try {
      const systemNotificationRepostory = tenantConnection
        ? this.repositoryProvider.getRepository(
            tenantConnection,
            SystemNotificationEntity,
          )
        : querRunnerManager.getRepository(SystemNotificationEntity);

      const systemNotificationRecepientRepostory = tenantConnection
        ? this.repositoryProvider.getRepository(
            tenantConnection,
            SystemNotificationRecepientEntity,
          )
        : querRunnerManager.getRepository(SystemNotificationRecepientEntity);

      const { user_ids, ...restCreateData } = createData;
      const systemNotificationResult =
        await systemNotificationRepostory.insert(restCreateData);

      const systemNotificationRecepients = user_ids.map((userId) => ({
        system_notification_id: systemNotificationResult.identifiers[0].id,
        user_id: userId,
      }));

      await systemNotificationRecepientRepostory.insert(
        systemNotificationRecepients,
      );
    } catch (error) {
      logError('Error creating system notification', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to create system notification',
      );
    }
  }

  async getUserSystemPermissions(
    tenantConnection: DataSource,
    queryParam: QueryParamOptionsDto,
    userId: Uuid,
  ): Promise<OffsetPaginatedDto<SystemNotificationListDto>> {
    try {
      const systemNotificationRepostory = this.repositoryProvider.getRepository(
        tenantConnection,
        SystemNotificationEntity,
      );

      const query = await systemNotificationRepostory
        .createQueryBuilder('systemNotification')
        .leftJoinAndSelect(
          'systemNotification.system_notification_recepient',
          'system_notification_recepient',
        )
        .select([
          'systemNotification.id',
          'systemNotification.subject',
          'systemNotification.body',
          'system_notification_recepient.id',
          'system_notification_recepient.is_read',
          'system_notification_recepient.read_at',
          'system_notification_recepient.created_at',
        ])
        .where('system_notification_recepient.user_id = :userId', { userId })
        .orderBy('system_notification_recepient.created_at', 'DESC');

      if (queryParam.q) {
        const searchFields = ['subject', 'body']; // Add all searchable string columns
        const searchQuery = searchFields
          .map((field) => `${field} ILIKE :q`)
          .join(' OR ');

        query.andWhere(`(${searchQuery})`, { q: `%${queryParam.q}%` });
      }

      const [list, metaDto] =
        await applyPaginationAndColumns<SystemNotificationEntity>(
          query,
          queryParam,
          'systemNotification',
          {
            skipCount: false,
            takeAll: false,
          },
        );

      return new OffsetPaginatedDto(
        plainToInstance(SystemNotificationListDto, list, {
          excludeExtraneousValues: true,
        }),
        metaDto,
      );
    } catch (error) {
      this.logger.error('Error fetching records', error);
      throw new InternalServerErrorException('Failed to retrieve records');
    }
  }

  async updateIsRead(
    tenantConnection: DataSource,
    notificationRecepients: UpdateSystemNotificationRecepientsDto,
  ): Promise<CommonResponseDto> {
    try {
      const systemNotificationRecepientRepostory =
        this.repositoryProvider.getRepository(
          tenantConnection,
          SystemNotificationRecepientEntity,
        );

      const result = await systemNotificationRecepientRepostory
        .createQueryBuilder()
        .update()
        .set({
          is_read: true,
          read_at: () => 'CURRENT_TIMESTAMP',
        })
        .whereInIds(notificationRecepients.recepientIds)
        .execute();

      if (result.affected === 0) {
        throw new NotFoundException('No records found for the provided IDs');
      }

      return { message: 'Is Read Status updated successfully' };
    } catch (error) {
      logError(`Error Updating Is Read`, this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to update Is Read status');
    }
  }

  async getNotificationNotReadCount(
    tenantConnection: DataSource,
    userId: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const systemNotificationRepostory = this.repositoryProvider.getRepository(
        tenantConnection,
        SystemNotificationEntity,
      );

      const notReadCount = await systemNotificationRepostory
        .createQueryBuilder('systemNotification')
        .leftJoinAndSelect(
          'systemNotification.system_notification_recepient',
          'system_notification_recepient',
        )
        .where('system_notification_recepient.user_id = :userId', { userId })
        .andWhere('system_notification_recepient.is_read = false')
        .getCount();

      return {
        data: {
          notReadCount: notReadCount,
        },
      };
    } catch (error) {
      logError(
        'Error fetching notification not read count',
        this.logger,
        error,
      );
      throw new InternalServerErrorException(
        'Failed to retrieve notification count',
      );
    }
  }
}
