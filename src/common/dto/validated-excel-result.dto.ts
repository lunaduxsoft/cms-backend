import { Uuid } from '../types/common.type';

export class ValidatedExcelResultDto<T> {
  validRows: T[];
  invalidRows: ExcelRowAuditLogErrorDto[];
}

export class ExcelRowAuditLogErrorDto {
  entityType: string;
  rowNumber: number;
  // rowData: any;
  errorMessage: string;
}
