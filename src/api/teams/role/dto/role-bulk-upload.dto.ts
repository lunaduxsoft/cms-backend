import {
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';

export class RoleBulkUploadRowDto {
  @IsNotEmpty()
  @IsString()
  @IsIn(['Role'], { message: 'Master Name must be "Role"' })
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
