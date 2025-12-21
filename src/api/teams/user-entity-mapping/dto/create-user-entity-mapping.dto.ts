import { Uuid } from 'src/common/types/common.type';
import { Type } from 'class-transformer';
import { IsArray, IsNotEmpty, IsUUID, ValidateNested } from 'class-validator';
import { EntityHierarchyDto } from 'src/common/dto/entity-hierarchy-dto';
import { ApiProperty } from '@nestjs/swagger';

export class CreateUserEntityMappingDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  user_id: Uuid;

  @ApiProperty()
  @IsNotEmpty()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => EntityHierarchyDto)
  entity_mapping: EntityHierarchyDto[];
}
