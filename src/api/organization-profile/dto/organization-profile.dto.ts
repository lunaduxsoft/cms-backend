import { Expose } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';

export class OrganizationProfileDto {
  @Expose()
  id: Uuid;

  @Expose()
  name: string;

  @Expose()
  domain_name: string;

  @Expose()
  logo_url?: string; 
}
