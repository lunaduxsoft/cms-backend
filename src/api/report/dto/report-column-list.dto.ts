import { Expose, Type } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { Uuid } from 'src/common/types/common.type';
import { IsNotEmpty, IsUUID } from 'class-validator';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';

export class ReportColumnsListDto {
  @Expose()
  id: Uuid;

  @Expose()
  @Type(() => MinimalObjectDto)
  form_field: MinimalObjectDto;

  @Expose()
  sequence_order: number;
}
