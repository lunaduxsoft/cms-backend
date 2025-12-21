import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsUUID } from 'class-validator';
import { Uuid } from 'src/common/types/common.type';
import { RequestStatus } from 'src/constants/enums/request-management/request.enum';

export class UpdateStatusDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  request_id: Uuid;

  @ApiProperty()
  @IsNotEmpty()
  @IsEnum(RequestStatus)
  status: RequestStatus;
}
