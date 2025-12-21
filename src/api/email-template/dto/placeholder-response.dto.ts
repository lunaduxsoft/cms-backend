import { Expose } from 'class-transformer';

export class PlaceholderDto {
  @Expose()
  key: string;
}

export class PlaceholderResponseDto {
  @Expose()
  common_placeholders: PlaceholderDto[];

  @Expose()
  template_specific_placeholders: PlaceholderDto[];
}
