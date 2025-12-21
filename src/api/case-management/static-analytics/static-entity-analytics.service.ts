import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { Brackets, DataSource } from 'typeorm';
import { StaticAnalyticsQueryOptionsDto } from './dto/static-analytics-query-params.dto';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { CaseEntity } from 'src/api/case-management/case/entities/case.entity';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { UserEntityMappingService } from 'src/api/teams/user-entity-mapping/user-entity-mapping.service';

@Injectable()
export class StaticEntityAnalyticsService {
  private readonly logger = new Logger(StaticEntityAnalyticsService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    private readonly userEntityMappingService: UserEntityMappingService,
  ) {}

  async entityCasesStatusWise(
    tenantConnection: DataSource,
    queryParam: StaticAnalyticsQueryOptionsDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const caseRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CaseEntity,
      );

      // const userEntityMappingGroups =
      //   await this.userEntityMappingService.getUserEntityMapping(
      //     tenantConnection,
      //     user.id,
      //   );

      // const [accessFilter, paramMap] = this.buildEntityAccessFilter(
      //   userEntityMappingGroups,
      // );

      const query = await caseRepository
        .createQueryBuilder('case')
        .leftJoinAndSelect(
          'case.entity_hierarchy_mapping',
          'entity_hierarchy_mapping',
        )
        .leftJoinAndSelect('entity_hierarchy_mapping.entity', 'entity')
        .leftJoinAndSelect('case.case_status', 'case_status')
        .select('COUNT(*)', 'count')
        .addSelect('case_status.name', 'case_status')
        .where('case.is_active = true')
        .groupBy('case_status.name');

      if (queryParam.levelId) {
        query.andWhere(
          'entity_hierarchy_mapping.level_hierarchy_id = :levelId',
          {
            levelId: queryParam.levelId,
          },
        );
      }

      if (queryParam.entityId) {
        query.andWhere('entity_hierarchy_mapping.entity_id = :entityId', {
          entityId: queryParam.entityId,
        });
      }

      // query.andWhere(accessFilter, paramMap);

      if (queryParam.entityBreakdown) {
        query
          .addSelect('entity.id', 'entity_id')
          .addSelect('entity.name', 'entity_name')
          .addGroupBy('entity.name')
          .addGroupBy('entity.id');
      }

      if (queryParam.groupBreakdown) {
        query
          .leftJoinAndSelect('case.case_assignment', 'case_assignment')
          .leftJoinAndSelect('case_assignment.assigned_group', 'assigned_group')
          .addSelect('assigned_group.name', 'group_name')
          .addGroupBy('assigned_group.name');
      }

      if (queryParam.fromDate) {
        query.andWhere('case.created_at >= :fromDate', {
          fromDate: queryParam.fromDate,
        });
      }
      if (queryParam.toDate) {
        query.andWhere('case.created_at <= :toDate', {
          toDate: queryParam.toDate,
        });
      }

      const cases = await query.getRawMany();

      return {
        data: cases,
      };
    } catch (error) {
      logError(
        'Error fetching Entity Active Cases - Case Status Wise',
        this.logger,
        error,
      );
      throw new InternalServerErrorException(
        'Failed to fetch Entity Active Cases',
      );
    }
  }

  async entityCasesInternalStatusWise(
    tenantConnection: DataSource,
    queryParam: StaticAnalyticsQueryOptionsDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const caseRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CaseEntity,
      );

      const query = await caseRepository
        .createQueryBuilder('case')
        .leftJoinAndSelect(
          'case.entity_hierarchy_mapping',
          'entity_hierarchy_mapping',
        )
        .leftJoinAndSelect('entity_hierarchy_mapping.entity', 'entity')
        .select('COUNT(*)', 'count')
        .addSelect('case.is_active', 'is_active')
        .groupBy('case.is_active');

      if (queryParam.levelId) {
        query.andWhere(
          'entity_hierarchy_mapping.level_hierarchy_id = :levelId',
          {
            levelId: queryParam.levelId,
          },
        );
      }

      if (queryParam.entityBreakdown) {
        query
          .addSelect('entity.id', 'entity_id')
          .addSelect('entity.name', 'entity_name')
          .addGroupBy('entity.name')
          .addGroupBy('entity.id');
      }

      if (queryParam.entityId) {
        query.andWhere('entity_hierarchy_mapping.entity_id = :entityId', {
          entityId: queryParam.entityId,
        });
      }

      if (queryParam.groupBreakdown) {
        query
          .leftJoinAndSelect('case.case_assignment', 'case_assignment')
          .leftJoinAndSelect('case_assignment.assigned_group', 'assigned_group')
          .addSelect('assigned_group.name', 'group_name')
          .addGroupBy('assigned_group.name');
      }

      if (queryParam.fromDate) {
        query.andWhere('case.created_at >= :fromDate', {
          fromDate: queryParam.fromDate,
        });
      }
      if (queryParam.toDate) {
        query.andWhere('case.created_at <= :toDate', {
          toDate: queryParam.toDate,
        });
      }

      const cases = await query.getRawMany();

      const statusBreakdown = cases.map((row) => ({
        entity_name: row.entity_name,
        label: row.is_active ? 'Active' : 'Inactive',
        count: Number(row.count),
      }));

      return {
        data: { statusBreakdown },
      };
    } catch (error) {
      logError(
        'Error fetching Entity Cases - Internal Status Wise',
        this.logger,
        error,
      );
      throw new InternalServerErrorException(
        'Failed to fetch Entity Cases - Internal Status Wise',
      );
    }
  }

  // buildEntityAccessFilter(
  //   groups: UserEntityMappingGroup[],
  //   alias = 'entity_hierarchy_mapping',
  // ): [Brackets, Record<string, any>] {
  //   const params: Record<string, any> = {};
  //   let counter = 0;

  //   const brackets = new Brackets((qb) => {
  //     groups.forEach((group, groupIdx) => {
  //       qb.orWhere(
  //         new Brackets((subQb) => {
  //           group.user_entity_mapping.forEach((mapping) => {
  //             const levelParam = `level_${counter}`;
  //             const entityParam = `entity_${counter}`;
  //             params[levelParam] = mapping.level_hierarchy_id;
  //             params[entityParam] = mapping.entity.id;

  //             subQb.andWhere(
  //               `(${alias}.level_hierarchy_id = :${levelParam} AND ${alias}.entity_id = :${entityParam})`,
  //             );

  //             counter++;
  //           });
  //         }),
  //       );
  //     });
  //   });

  //   return [brackets, params];
  // }
}
