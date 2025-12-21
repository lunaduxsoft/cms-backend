import { Uuid } from 'aws-sdk/clients/groundstation';
import { IsNotEmpty, IsUUID, IsNumber } from 'class-validator';

export class CaseFormMetaDto {
  @IsNotEmpty()
  @IsUUID('4')
  form_type_id: Uuid;

  @IsNotEmpty()
  @IsUUID('4')
  form_id: Uuid;

  @IsNotEmpty()
  @IsNumber()
  sequence_order: number;
}
