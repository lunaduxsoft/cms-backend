import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsUUID } from 'class-validator';
import { Uuid } from 'src/common/types/common.type';
import { RequestDocumentType } from 'src/constants/enums/request-management/request.enum';

export class RequestDocumentQueryParamsDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  requestId: Uuid;

  @ApiProperty({ enum: RequestDocumentType })
  @IsNotEmpty()
  @IsEnum(RequestDocumentType)
  requestDocumentType: RequestDocumentType;
}
