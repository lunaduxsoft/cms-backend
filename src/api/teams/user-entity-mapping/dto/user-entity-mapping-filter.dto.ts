import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsUUID } from 'class-validator';
import { Uuid } from 'src/common/types/common.type';

export class UserEntityMappingFilterDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsNumber()
  level_hierarchy_id: number;

  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  entity_id: Uuid;
}
