import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { EntityHierarchyEntity } from 'src/api/entity-hierarchy-module/entity-hierarchy/entities/entity-hierarchy.entity';
import { EntityLevelEntity } from 'src/api/entity-hierarchy-module/entity-level/entities/entity-level.entity';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { applyPaginationAndColumns } from 'src/utils/offset-pagination';
import { DataSource } from 'typeorm';
import { CaseFilterFields } from '../constants/case-filter-fields.constant';
import { CaseFilterDto } from '../dto/case-filter.dto';
import { CaseListDto } from '../dto/case-list-dto';
import { CaseQueryOptionsDto } from '../dto/case-query-options.dto';
import { CaseEntity } from '../entities/case.entity';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { FilterType } from 'src/constants/enums/system.enums';

@Injectable()
export class CaseFilterService {
  private readonly logger = new Logger(CaseFilterService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async getColumns(tenantConnection: DataSource): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const filters = [];
      const entity_levels = await queryRunner.manager
        .getRepository(EntityLevelEntity)
        .createQueryBuilder('entity_level')
        .select([
          'entity_level.id',
          'entity_level.name',
          'entity_level.level_hierarchy',
          'entity_level.is_active',
        ])
        .orderBy('entity_level.level_hierarchy', 'ASC')
        .where('entity_level.is_active = true')
        .getMany();

      const entityHierarchyRepository = queryRunner.manager.getRepository(
        EntityHierarchyEntity,
      );

      const entityLevelsWithValues = await Promise.all(
        entity_levels.map(async (level) => {
          const values = await entityHierarchyRepository
            .createQueryBuilder('entity')
            .select([
              'entity.id',
              'entity.name',
              'entity.level_hierarchy_id',
              'entity.is_active',
            ])
            .where('entity.level_hierarchy_id = :id', {
              id: level.level_hierarchy,
            })
            .andWhere('entity.is_active = true')
            .getMany();

          return {
            ...level,
            values,
          };
        }),
      );

      filters.push({
        entity_levels: entityLevelsWithValues,
      });

      const fieldPromises = CaseFilterFields.map(async (field) => {
        if (field.foreign_key) {
          const values = await queryRunner.manager
            .getRepository(field.reference)
            .createQueryBuilder()
            .select(field.selectKey)
            .orderBy('created_at', 'ASC')
            .where(`"is_active" = true`)
            .getRawMany();

          return {
            ...field,
            values,
          };
        } else {
          return field;
        }
      });

      const resolvedFields = await Promise.all(fieldPromises);
      filters.push(...resolvedFields);

      await queryRunner.commitTransaction();
      return {
        data: filters,
      };
    } catch (error) {
      logError('Error fetching case filter metadata', this.logger, error);
      await queryRunner.rollbackTransaction();
      throw new InternalServerErrorException(
        'Failed to fetch case filter metadata',
      );
    }
  }

  async getFilteredCases(
    tenantConnection: DataSource,
    queryParam: CaseQueryOptionsDto,
    filterGroups: CaseFilterDto,
    user: MinimalUserDto,
  ): Promise<OffsetPaginatedDto<CaseListDto>> {
    try {
      const caseRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CaseEntity,
      );

      const qb = await caseRepository
        .createQueryBuilder('casetable')
        .leftJoinAndSelect('casetable.product_type', 'product_type')
        .leftJoinAndSelect(
          'casetable.incident_categorization',
          'incident_categorization',
        )
        .leftJoinAndSelect('casetable.case_status', 'case_status')
        .leftJoinAndSelect('casetable.case_assignment', 'case_assignment')
        .leftJoinAndSelect('case_assignment.assigned_user', 'assigned_user')
        .leftJoinAndSelect('case_assignment.assigned_group', 'assigned_group')
        .leftJoinAndSelect('case_assignment.case_user_level', 'case_user_level')
        .leftJoinAndSelect('casetable.created', 'created')
        .leftJoinAndSelect('casetable.updated', 'updated')
        .leftJoinAndSelect(
          'case_user_level.case_step_status',
          'case_step_status',
        )
        .leftJoinAndSelect(
          'casetable.entity_hierarchy_mapping',
          'entity_hierarchy_mapping',
        )
        .leftJoinAndSelect(
          'entity_hierarchy_mapping.level_hierarchy',
          'level_hierarchy',
        )
        .leftJoinAndSelect('entity_hierarchy_mapping.entity', 'entity')
        .select([
          'casetable.id',
          'casetable.case_id',
          'casetable.is_active',
          'casetable.created_at',
          'casetable.updated_at',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
          'product_type.id',
          'product_type.name',
          'incident_categorization.id',
          'incident_categorization.name',
          'case_status.id',
          'case_status.name',
          'entity_hierarchy_mapping.id',
          'level_hierarchy.name',
          'entity.name',
          'case_assignment.id',
          'case_assignment.is_active',
          'assigned_user.first_name',
          'assigned_user.middle_name',
          'assigned_user.last_name',
          'assigned_group.name',
          'case_user_level.id',
          'case_user_level.assigned_user_id',
          'case_step_status.step_status',
        ])
        .orderBy('casetable.created_at', 'DESC');

      switch (queryParam.caseTabFilter) {
        case 'AwaitingAction':
          qb.andWhere('casetable.is_active = :status', {
            status: true,
          });
          qb.andWhere('casetable.assigned_user_id = :userId', {
            userId: user.id,
          });
          // qb.andWhere('case_step_status.step_status = :setpStatus', {
          //   setpStatus: CaseStepStatus.ACTIVE,
          // });
          break;
        case 'MyActive':
          qb.andWhere('casetable.is_active = :status', {
            status: true,
          });
          qb.andWhere('case_user_level.assigned_user_id = :userId', {
            userId: user.id,
          });
          break;
        case 'MyClosed':
          qb.andWhere('casetable.is_active = :status', {
            status: false,
          });
          qb.andWhere('case_user_level.assigned_user_id = :userId', {
            userId: user.id,
          });
          break;
        case 'AllActive':
          qb.andWhere('casetable.is_active = :status', {
            status: true,
          });
          break;
        case 'AllClosed':
          qb.andWhere('casetable.is_active = :status', {
            status: false,
          });
          break;
        default:
          // No filter applied
          break;
      }

      filterGroups.filterGroups.forEach((group, groupIndex) => {
        const groupConditions: string[] = [];
        const groupParams: Record<string, any> = {};

        group.filters.forEach((filter, filterIndex) => {
          if (filter.filter_type === FilterType.ENTITY_HIERARCHY) {
            const levelParamKey = `level_${groupIndex}_${filterIndex}`;
            const entityParamKey = `entity_${groupIndex}_${filterIndex}`;

            const levelCondition = `entity_hierarchy_mapping.level_hierarchy_id = :${levelParamKey}`;
            groupParams[levelParamKey] = Number(filter.column); // column is level_hierarchy_id

            let entityCondition = '';
            switch (filter.operator) {
              case 'EQUALS':
                entityCondition = `entity_hierarchy_mapping.entity_id = :${entityParamKey}`;
                groupParams[entityParamKey] = filter.value[0];
                break;

              case 'NOTEQUALS':
                entityCondition = `entity_hierarchy_mapping.entity_id != :${entityParamKey}`;
                groupParams[entityParamKey] = filter.value[0];
                break;

              case 'IS_ANY_OF':
                entityCondition = `entity_hierarchy_mapping.entity_id IN (:...${entityParamKey})`;
                groupParams[entityParamKey] = filter.value;
                break;

              case 'IS_NOT_ANY_OF':
                entityCondition = `entity_hierarchy_mapping.entity_id NOT IN (:...${entityParamKey})`;
                groupParams[entityParamKey] = filter.value;
                break;

              default:
                throw new BadRequestException(
                  `Unsupported operator for ENTITY_HIERARCHY filter: ${filter.operator}`,
                );
            }

            groupConditions.push(`(${levelCondition} AND ${entityCondition})`);
          } else {
            const paramKey = `param_${groupIndex}_${filterIndex}`;
            const alias = 'casetable';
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
                    `BETWEEN operator requires two values`,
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
          }
        });
        const groupSql = groupConditions.join(' AND ');
        if (groupIndex === 0) {
          qb.where(`(${groupSql})`, groupParams);
        } else {
          qb.orWhere(`(${groupSql})`, groupParams);
        }
      });
      if (queryParam.q) {
        const searchFields = [
          'casetable.case_id',
          'product_type.name',
          'level_hierarchy.name',
          'entity.name',
        ]; // Add all searchable string columns
        const searchQuery = searchFields
          .map((field) => {
            if (field === 'casetable.case_id') {
              return `CAST(${field} AS TEXT) ILIKE :q`;
            }
            return `${field} ILIKE :q`;
          })
          .join(' OR ');

        qb.andWhere(`(${searchQuery})`, { q: `%${queryParam.q}%` });
      }

      const [caseList, metaDto] = await applyPaginationAndColumns<CaseEntity>(
        qb,
        queryParam,
        'casetable',
        {
          skipCount: false,
          takeAll: false,
        },
      );
      return new OffsetPaginatedDto(
        plainToInstance(CaseListDto, caseList, {
          excludeExtraneousValues: true,
        }),
        metaDto,
      );
    } catch (error) {
      logError('Error fetching filtered case data', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to fetched filtered case data',
      );
    }
  }
}
