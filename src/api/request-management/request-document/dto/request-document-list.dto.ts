import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { Uuid } from 'src/common/types/common.type';
import { RequestDocumentType } from 'src/constants/enums/request-management/request.enum';

export class RequestDocumentListDto {
  @ApiProperty()
  @Expose()
  id: Uuid;

  @ApiProperty()
  @Expose()
  request_id: Uuid;

  @ApiProperty()
  @Expose()
  filename: string;

  @ApiProperty()
  @Expose()
  key: string;

  @ApiProperty()
  @Expose()
  mimetype: string;

  @ApiProperty()
  @Expose()
  downloadUrl: string;

  @ApiProperty()
  @Expose()
  request_document_type: RequestDocumentType;

  @ApiProperty()
  @Expose()
  @Type(() => MinimalUserDto)
  uploaded: MinimalUserDto[];
}
