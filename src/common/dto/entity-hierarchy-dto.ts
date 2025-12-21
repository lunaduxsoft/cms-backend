import { IsNotEmpty, IsNumber, IsUUID } from 'class-validator';
import { Uuid } from '../types/common.type';

export class EntityHierarchyDto {
  @IsNotEmpty()
  @IsNumber()
  level_hierarchy_id: number;

  @IsNotEmpty()
  @IsUUID('4')
  entity_id: Uuid;
}
