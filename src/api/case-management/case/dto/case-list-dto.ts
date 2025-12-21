import { Expose, Type } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { Uuid } from 'src/common/types/common.type';
import { CaseAssignmentDto } from './case-assignment.dto';

export class EntityHierarchyMappingDto {
  @Expose()
  level_hierarchy_id: number;

  @Expose()
  @Type(() => MinimalObjectDto)
  level_hierarchy: MinimalObjectDto;

  @Expose()
  @Type(() => MinimalObjectDto)
  entity: MinimalObjectDto;
}

export class CaseListDto {
  @Expose()
  id: Uuid;

  @Expose()
  case_id: number;

  @Expose()
  @Type(() => MinimalObjectDto)
  product_type: MinimalObjectDto;

  @Expose()
  @Type(() => MinimalObjectDto)
  incident_categorization: MinimalObjectDto;

  @Expose()
  is_active: boolean;

  @Expose()
  @Type(() => MinimalObjectDto)
  case_status: MinimalObjectDto;

  @Expose()
  @Type(() => CaseAssignmentDto)
  case_assignment: CaseAssignmentDto[];

  @Expose()
  @Type(() => MinimalUserDto)
  created: MinimalUserDto;

  @Expose()
  @Type(() => Date)
  created_at: Date;

  @Expose()
  @Type(() => Date)
  updated_at: Date;

  @Expose()
  @Type(() => EntityHierarchyMappingDto)
  entity_hierarchy_mapping: EntityHierarchyMappingDto;
}
