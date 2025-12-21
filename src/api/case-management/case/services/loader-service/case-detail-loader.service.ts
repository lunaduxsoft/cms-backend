import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { Uuid } from 'src/common/types/common.type';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { CaseEntity } from '../../entities/case.entity';
import { ConstraintType } from 'src/constants/enums/permission.enums';
import { RolePermissionConstraintEntity } from 'src/api/teams/permission/entities/role-permission-constraint.entity';

@Injectable()
export class CaseDetailLoaderService {
  private readonly logger = new Logger(CaseDetailLoaderService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async loadCaseById(
    tenantConnection: DataSource,
    caseId: Uuid,
    userId: Uuid,
  ): Promise<CaseEntity> {
    try {
      const caseRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CaseEntity,
      );

      const constraintRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        RolePermissionConstraintEntity,
      );

      const allowedFormTypeConstraints = await constraintRepository
        .createQueryBuilder('constraint')
        .leftJoinAndSelect('constraint.rolePermission', 'rolePermission')
        .leftJoinAndSelect('rolePermission.role', 'role')
        .leftJoinAndSelect('role.users', 'users')
        .select('constraint.value', 'value')
        .where('users.id = :userId', { userId })
        .andWhere('constraint.constraint_type = :constraintType', {
          constraintType: ConstraintType.FORM_TYPE,
        })
        .getRawMany();

      const allowedFormTypeIds = allowedFormTypeConstraints.map((c) => c.value);

      const caseDataQuery = await caseRepository
        .createQueryBuilder('case')
        .leftJoinAndSelect(
          'case.entity_hierarchy_mapping',
          'entity_hierarchy_mapping',
        )
        .leftJoinAndSelect(
          'entity_hierarchy_mapping.level_hierarchy',
          'level_hierarchy',
        )
        .leftJoinAndSelect('entity_hierarchy_mapping.entity', 'entity')
        .leftJoinAndSelect(
          'case.case_assignment',
          'case_assignment',
          'case_assignment.is_active = :isActive',
          { isActive: true },
        )
        .leftJoinAndSelect('case_assignment.assigned_user', 'assigned_user')
        .leftJoinAndSelect('case_assignment.assigned_group', 'assigned_group')
        .leftJoinAndSelect('case.product_type', 'product_type')
        .leftJoinAndSelect(
          'case.case_form_type_mapping',
          'case_form_type_mapping',
        )
        .leftJoinAndSelect('case_form_type_mapping.form_type', 'form_type')
        .leftJoinAndSelect('case.created', 'created')
        .select([
          'case.id',
          'case.case_id',
          'case.reference_id',
          'case.product_type_id',
          'case.incident_categorization_id',
          'case.is_active',
          'case.case_status_id',
          'case.case_sub_status_id',
          'case.created_at',
          'case.updated_at',
          'case.is_quick_add',
          'product_type.id',
          'product_type.name',
          'case_assignment.id',
          'assigned_user.first_name',
          'assigned_user.middle_name',
          'assigned_user.last_name',
          'assigned_group.name',
          'entity_hierarchy_mapping.id',
          'entity_hierarchy_mapping.level_hierarchy_id',
          'level_hierarchy.name',
          'entity.name',
          'case_form_type_mapping.id',
          'case_form_type_mapping.sequence_order',
          'form_type.id',
          'form_type.name',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
        ])
        .where('case.id = :caseId', { caseId: caseId })
        .orderBy('case_form_type_mapping.sequence_order', 'ASC');

      if (allowedFormTypeIds.length > 0) {
        caseDataQuery.andWhere('form_type.id IN (:...allowedIds)', {
          allowedIds: allowedFormTypeIds,
        });
      }

      const caseData = caseDataQuery.getOne();

      return caseData;
    } catch (error) {
      logError(
        `Error fetching case data with id : ${caseId}`,
        this.logger,
        error,
      );
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to fetch case data');
    }
  }
}
