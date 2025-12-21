import { ArrayMinSize, IsArray, IsNotEmpty, IsUUID } from 'class-validator';
import { Uuid } from 'src/common/types/common.type';

export class UpdateSystemNotificationRecepientsDto {
  @IsNotEmpty()
  @IsArray()
  @ArrayMinSize(1, {
    message: 'At least one notification is required',
  })
  @IsUUID('4', { each: true, message: 'Invalid UUID format in Ids array' })
  recepientIds?: Uuid[];
}
