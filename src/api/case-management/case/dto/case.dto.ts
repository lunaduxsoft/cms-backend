import { Expose, Type } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { EntityHierarchyMappingDto } from './case-list-dto';
import { Uuid } from 'src/common/types/common.type';
import { CaseAssignmentDto } from './case-assignment.dto';
class CaseFormTypeMappingDto {
  @Expose()
  id: Uuid;

  @Expose()
  sequence_order: number;

  @Expose()
  @Type(() => MinimalObjectDto)
  form_type: MinimalObjectDto[];
}

export class CaseDto {
  @Expose()
  id: Uuid;

  @Expose()
  case_id: string;

  @Expose()
  reference_id: string;

  @Expose()
  product_type_id: Uuid;

  @Expose()
  @Type(() => MinimalObjectDto)
  product_type: MinimalObjectDto;

  @Expose()
  incident_categorization_id: Uuid;

  @Expose()
  @Type(() => CaseAssignmentDto)
  case_assignment: CaseAssignmentDto[];

  @Expose()
  case_status_id: Uuid;

  @Expose()
  case_sub_status_id: Uuid;

  @Expose()
  is_active: boolean;

  @Expose()
  is_quick_add: boolean;

  @Expose()
  @Type(() => MinimalUserDto)
  created: MinimalUserDto[];

  @Expose()
  @Type(() => Date)
  created_at: Date;

  @Expose()
  @Type(() => Date)
  updated_at: Date;

  @Expose()
  @Type(() => EntityHierarchyMappingDto)
  entity_hierarchy_mapping: EntityHierarchyMappingDto;

  @Expose()
  @Type(() => CaseFormTypeMappingDto)
  case_form_type_mapping: CaseFormTypeMappingDto[];
}
