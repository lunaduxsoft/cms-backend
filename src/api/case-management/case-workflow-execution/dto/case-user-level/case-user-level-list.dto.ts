import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { Uuid } from 'src/common/types/common.type';

export class CaseUserLevelListDto {
  @ApiProperty()
  @Expose()
  id: Uuid;

  @ApiProperty()
  @Expose()
  sequence_order: number;

  @ApiProperty()
  @Expose()
  @Type(() => MinimalUserDto)
  assigned_user: MinimalUserDto;
}
