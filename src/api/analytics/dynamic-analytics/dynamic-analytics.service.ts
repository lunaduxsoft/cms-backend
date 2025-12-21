import { DataSource } from 'typeorm';
import { AnalyticsComponentEntity } from './entities/analytics-component.entity';
import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { plainToInstance } from 'class-transformer';
import { DashboardComponentListDto } from './dto/dynamic-analytics-component-list.dto';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { CommonReorderDto } from 'src/common/dto/common-reorder.dto';
@Injectable()
export class DynamicAnalyticsService {
  private readonly logger = new Logger(DynamicAnalyticsService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async getAllAnalyticsComponents(
    tenantConnection: DataSource,
  ): Promise<CommonResponseDto> {
    try {
      const dashbordComponentRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        AnalyticsComponentEntity,
      );

      const dashboardComponents = await dashbordComponentRepository
        .createQueryBuilder('dashboardComponent')
        .getMany();

      return {
        data: plainToInstance(DashboardComponentListDto, dashboardComponents, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      logError('Error fetching Dashboard Components', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to fetch Dashboard Component',
      );
    }
  }

  async reorderComponents(
    tenantConnection: DataSource,
    reOrderComponent: CommonReorderDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const currentRecord = await queryRunner.manager
        .getRepository(AnalyticsComponentEntity)
        .createQueryBuilder('analytics')
        .where('analytics.id = :id', { id: reOrderComponent.id })
        .select([
          'analytics.id as id',
          'analytics.sequence_order as sequence_order',
        ])
        .getRawOne();

      if (!currentRecord)
        throw new BadRequestException(
          `Component with ID ${reOrderComponent.id} does not exists`,
        );

      const currentOrder = currentRecord.sequence_order;
      const newOrder = reOrderComponent.sequence_order;

      // pratham - Temporarily set to an out-of-range value to avoid unique constraint collision
      await queryRunner.manager
        .createQueryBuilder()
        .update(AnalyticsComponentEntity)
        .set({ sequence_order: -9999 }) // neutral value
        .where('id = :id', { id: reOrderComponent.id })
        .execute();

      //Update sequence_order
      if (newOrder > currentOrder) {
        // Moving down: Decrement sequence_order
        await queryRunner.manager
          .createQueryBuilder()
          .update(AnalyticsComponentEntity)
          .set({ sequence_order: () => `"sequence_order" - 1` })
          .where(
            'sequence_order > :currentOrder AND sequence_order <= :newOrder',
            {
              currentOrder,
              newOrder,
            },
          )
          .execute();
      } else if (newOrder < currentOrder) {
        // Moving up: Increment sequence_order for fields that are moved up
        await queryRunner.manager
          .createQueryBuilder()
          .update(AnalyticsComponentEntity)
          .set({ sequence_order: () => `"sequence_order" + 1` })
          .where(
            'sequence_order >= :newOrder AND sequence_order < :currentOrder',
            {
              currentOrder,
              newOrder,
            },
          )
          .execute();
      }

      //Set the new sequence_order
      await queryRunner.manager
        .createQueryBuilder()
        .update(AnalyticsComponentEntity)
        .set({
          sequence_order: reOrderComponent.sequence_order,
        })
        .where('id = :id', { id: reOrderComponent.id })
        .execute();

      await queryRunner.commitTransaction();
      return {
        message: 'Re Ordered Component successfully',
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError(`Error re ordering Component`, this.logger, error);
      throw new InternalServerErrorException(
        `Failed to re order Component :  ${error.message}`,
      );
    } finally {
      await queryRunner.release();
    }
  }
}
