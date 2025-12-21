import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsUUID,
  ValidateNested,
} from 'class-validator';
import { Uuid } from 'src/common/types/common.type';

export class CreateInvestigationConfigurationDto {
  @IsNotEmpty()
  @IsBoolean()
  is_enabled: boolean;

  @IsNotEmpty()
  @IsUUID('4')
  form_type_id: Uuid;

  @IsNotEmpty({ each: true })
  @ArrayMinSize(1)
  @IsUUID('4', { each: true, message: 'Invalid UUID format in Ids array' })
  form_ids: Uuid[];

  @IsOptional()
  @IsUUID('4')
  group_id: Uuid;
}
