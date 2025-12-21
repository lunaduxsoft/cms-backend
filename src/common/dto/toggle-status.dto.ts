import { IsArray, IsNotEmpty, IsUUID } from 'class-validator';
import { Uuid } from '../types/common.type';

export class StatusDto {
  @IsNotEmpty()
  @IsArray()
  @IsUUID('4', { each: true, message: 'Invalid UUID format in Ids array' })
  ids: Uuid[];
}
