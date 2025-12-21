import { ApiProperty } from '@nestjs/swagger';
import { Uuid } from 'aws-sdk/clients/groundstation';
import { Expose, Type } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';

export class CaseAssignmentDto {
  @ApiProperty()
  @Expose()
  id: Uuid;

  @ApiProperty()
  @Expose()
  @Type(() => MinimalUserDto)
  assigned_user: MinimalUserDto[];

  @ApiProperty()
  @Expose()
  @Type(() => MinimalObjectDto)
  assigned_group: MinimalObjectDto[];
}
