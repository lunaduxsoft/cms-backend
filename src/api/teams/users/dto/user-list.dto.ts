import { Expose, Type } from 'class-transformer';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { Uuid } from 'src/common/types/common.type';
import { MinimalUserDto } from './minimal-user.dto';
import { UserInviteStatus } from 'src/constants/enums/system.enums';

export class UserListDto {
  @Expose()
  id: Uuid;

  @Expose()
  reference_id?: string;

  @Expose()
  employee_id: string;

  @Expose()
  first_name: string;

  @Expose()
  middle_name?: string;

  @Expose()
  last_name: string;

  @Expose()
  email_id: string;

  @Expose()
  mobile_number: string;

  @Expose()
  designation: string;

  @Expose()
  invite_status: string;

  @Expose()
  is_active: boolean;

  @Expose()
  invite_link: string;

  @Expose()
  @Type(() => MinimalUserDto)
  reporting_manager: MinimalUserDto;

  @Expose()
  @Type(() => MinimalObjectDto)
  groups: MinimalObjectDto[];

  @Expose()
  @Type(() => MinimalObjectDto)
  roles: MinimalObjectDto[];
}
