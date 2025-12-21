import { Uuid } from 'src/common/types/common.type';
import { Expose, Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class TrainingDocumentDto {
  @ApiProperty()
  @Expose()
  id: Uuid;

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
  @Type(() => Date)
  uploaded_at: Date;
}
