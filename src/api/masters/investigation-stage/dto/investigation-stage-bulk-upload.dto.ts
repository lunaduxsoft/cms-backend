import {
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';

export class InvestigationStageBulkUploadRowDto {
  @IsNotEmpty()
  @IsString()
  @IsIn(['Investigation Stage'], { message: 'Master Name must be "Investigation Stage"' })
  master_name: string;

  @IsNotEmpty()
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsNumber()
  rowNumber?: number;

  @IsNotEmpty()
  @IsString()
  @IsIn(['INSERT', 'UPDATE'], {
    message: 'action_type must be INSERT or UPDATE',
  })
  action_type: 'INSERT' | 'UPDATE';
}
