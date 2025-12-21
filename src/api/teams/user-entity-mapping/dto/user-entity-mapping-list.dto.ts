import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { Uuid } from 'src/common/types/common.type';

class UserEntityMapping {
  @ApiProperty()
  @Expose()
  level_hierarchy_id: Uuid;

  @ApiProperty()
  @Expose()
  @Type(() => MinimalObjectDto)
  level_hierarchy: MinimalObjectDto;

  @ApiProperty()
  @Expose()
  @Type(() => MinimalObjectDto)
  entity: MinimalObjectDto;
}

export class UserEntityMappingList {
  @ApiProperty()
  @Expose()
  id: Uuid;

  @ApiProperty()
  @Expose()
  @Type(() => UserEntityMapping)
  user_entity_mapping: UserEntityMapping;

  @ApiProperty()
  @Expose()
  @Type(() => Date)
  created_at: Date;

  @ApiProperty()
  @Expose()
  @Type(() => MinimalUserDto)
  created: MinimalUserDto;
}
