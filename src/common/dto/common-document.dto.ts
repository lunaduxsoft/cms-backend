import { Expose, Type } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { Uuid } from '../types/common.type';

export class CommonDocumentDto {
  @Expose()
  id: Uuid;

  @Expose()
  filename: string;

  @Expose()
  key: string;

  @Expose()
  mimetype: string;

  @Expose()
  @Type(() => MinimalUserDto)
  uploaded: MinimalUserDto[];
}
