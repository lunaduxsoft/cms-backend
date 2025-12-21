import { Uuid } from 'src/common/types/common.type';
import { Expose, Type } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { ApiProperty } from '@nestjs/swagger';
import { BulkUploadEntityType } from 'src/constants/enums/system.enums';

export class BulkUploadSummaryLogListDto {
  @ApiProperty()
  @Expose()
  id: Uuid;

  @ApiProperty({ enum: BulkUploadEntityType })
  @Expose()
  entity_type: string;

  @ApiProperty()
  @Expose()
  total: number;

  @ApiProperty()
  @Expose()
  success: number;

  @ApiProperty()
  @Expose()
  failed: number;

  @ApiProperty({ type: MinimalUserDto })
  @Expose()
  @Type(() => MinimalUserDto)
  uploaded: MinimalUserDto;

  @ApiProperty({ type: Date })
  @Expose()
  @Type(() => Date)
  created_at: Date;
}
