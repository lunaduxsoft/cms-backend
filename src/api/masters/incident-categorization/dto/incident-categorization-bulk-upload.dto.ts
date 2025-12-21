import {
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';

export class IncidentCategorizationBulkUploadRowDto {
  @IsNotEmpty()
  @IsString()
  @IsIn(['Incident Categorization'], {
    message: 'Master Name must be "Incident Categorization"',
  })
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
