import { Expose, Type } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';
import { MinimalUserDto } from './minimal-user.dto';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';

export class UserDto {
  @Expose()
  id: Uuid;

  @Expose()
  employee_id: string;

  @Expose()
  first_name: string;

  @Expose()
  middle_name: string;

  @Expose()
  last_name: string;

  @Expose()
  email_id: string;

  @Expose()
  mobile_number: string;

  @Expose()
  designation: string;

  @Expose()
  reference_id?: string;

  @Expose()
  @Type(() => MinimalUserDto)
  reporting_manager: MinimalUserDto;

  @Expose()
  is_active: boolean;

  @Expose()
  @Type(() => MinimalObjectDto)
  groups: MinimalObjectDto[];

  @Expose()
  @Type(() => MinimalObjectDto)
  roles: MinimalObjectDto[];

  @Expose()
  @Type(() => MinimalUserDto)
  created: MinimalUserDto;

  @Expose()
  @Type(() => Date)
  created_at: Date;

  @Expose()
  @Type(() => MinimalUserDto)
  updated: MinimalUserDto;

  @Expose()
  @Type(() => Date)
  updated_at: Date;
}
