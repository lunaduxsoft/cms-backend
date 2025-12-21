import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { TrainingDocumentDto } from './training-document.dto';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';

export class TrainingListDto {
  @ApiProperty()
  @Expose()
  name: string;

  @ApiProperty()
  @Expose()
  description: string;

  @ApiProperty()
  @Expose()
  @Type(() => MinimalUserDto)
  created: MinimalUserDto;

  @ApiProperty()
  @Expose()
  @Type(() => MinimalUserDto)
  updated: MinimalUserDto;

  @ApiProperty()
  @Expose()
  @Type(() => TrainingDocumentDto)
  training_documents: TrainingDocumentDto;
}
