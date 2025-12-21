import {
  ArrayMinSize,
  IsArray,
  IsNotEmpty,
  IsUUID,
  ValidateNested,
} from 'class-validator';
import { Uuid } from 'src/common/types/common.type';

export class MapEntityDto {
  @IsNotEmpty()
  @IsUUID('4')
  parent_id: Uuid;

  @IsNotEmpty({ each: true })
  @IsArray()
  @ArrayMinSize(1, {
    message: 'At least one entity is required',
  })
  @IsUUID('4', { each: true, message: 'Invalid UUID format in Ids array' })
  child_ids: Uuid[];
}
