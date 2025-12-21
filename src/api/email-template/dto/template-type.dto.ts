import { Expose } from 'class-transformer';

export class TemplateTypeDto {
  @Expose()
  key: string;

  @Expose()
  label: string;

  @Expose()
  description: string;

  @Expose()
  category: string;
}