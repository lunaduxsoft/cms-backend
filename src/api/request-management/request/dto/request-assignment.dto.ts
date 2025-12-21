import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { Uuid } from 'src/common/types/common.type';
import { RequestAssignmentType } from 'src/constants/enums/request-management/request.enum';

export class RequestAssignmentDto {
  @ApiProperty()
  @Expose()
  id: Uuid;

  @ApiProperty()
  @Expose()
  request_assignment_type: RequestAssignmentType;

  @ApiProperty()
  @Expose()
  @Type(() => MinimalUserDto)
  assigned_user: MinimalUserDto;
}
