import {
  BadRequestException,
  Injectable,
  Logger,
  PipeTransform,
  UnprocessableEntityException,
  ValidationError,
} from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import * as XLSX from 'xlsx';
import {
  ExcelRowAuditLogErrorDto,
  ValidatedExcelResultDto,
} from '../dto/validated-excel-result.dto';

type Preprocessor<T = any> = (row: Record<string, any>, index: number) => T;

interface ExcelRowsPipeOptions<T> {
  sheetIndex?: number;
  headerRow?: number;
  preprocessor?: Preprocessor<T>;
  masterName?: string;
}

interface ExcelRowDtoBase {
  rowNumber?: number;
}
@Injectable()
export class ExcelRowsPipe<T extends ExcelRowDtoBase>
  implements
    PipeTransform<Express.Multer.File, Promise<ValidatedExcelResultDto<T>>>
{
  private readonly logger = new Logger(ExcelRowsPipe.name);
  private readonly sheetIndex: number;
  private readonly headerRow: number;
  private readonly preprocessor?: Preprocessor<T>;
  private readonly masterName?: string;

  constructor(
    private readonly dto: new () => T,
    private readonly options?: ExcelRowsPipeOptions<T>,
  ) {
    this.sheetIndex = options?.sheetIndex ?? 0;
    this.headerRow = options?.headerRow ?? 1;
    this.preprocessor = options?.preprocessor;
    this.masterName = options?.masterName ?? 'Unknown';
  }

  async transform(
    file: Express.Multer.File,
  ): Promise<ValidatedExcelResultDto<T>> {
    if (!file?.buffer?.length) {
      throw new UnprocessableEntityException(
        'Uploaded Excel file is empty or corrupt.',
      );
    }

    try {
      const workbook = this.readWorkbook(file.buffer);
      const sheet = this.getSheet(workbook);
      const rawRows = this.extractRows(sheet);

      const validRows: T[] = [];
      const invalidRows: ExcelRowAuditLogErrorDto[] = [];

      for (const [index, rawRow] of rawRows.entries()) {
        const cleanedRow = this.cleanRawRow(rawRow);

        const preprocessed = this.preprocessor
          ? this.preprocessor(cleanedRow, index)
          : cleanedRow;

        preprocessed.rowNumber = index + this.headerRow;

        const transformed = plainToInstance(this.dto, preprocessed, {
          enableImplicitConversion: true,
        });

        const validationErrors: ValidationError[] = validateSync(transformed, {
          whitelist: true,
          forbidNonWhitelisted: true,
        });

        if (validationErrors.length > 0) {
          const errorMessage = validationErrors
            .map((err) => {
              if (err.constraints) {
                return Object.values(err.constraints).join(', ');
              }
              if (err.children?.length) {
                return err.children
                  .map((child) =>
                    child.constraints
                      ? Object.values(child.constraints).join(', ')
                      : 'Invalid nested object',
                  )
                  .join(', ');
              }
              // fallback for cases like forbidNonWhitelisted
              return `Validation failed on property "${err.property}"`;
            })
            .join('; ');

          invalidRows.push({
            entityType: this.masterName,
            rowNumber: index + this.headerRow,
            // rowData: rawRow,
            errorMessage,
          });
        } else {
          validRows.push(transformed);
        }
      }

      return { validRows, invalidRows };
    } catch (error) {
      logError('Failed to parse and validate Excel rows.', this.logger, error);
      throw new BadRequestException('Failed to process Excel file.');
    }
  }

  private readWorkbook(buffer: Buffer): XLSX.WorkBook {
    try {
      return XLSX.read(buffer, { type: 'buffer' });
    } catch {
      throw new BadRequestException('Uploaded file is not a valid Excel file.');
    }
  }

  private getSheet(workbook: XLSX.WorkBook): XLSX.WorkSheet {
    const sheetName = workbook.SheetNames[this.sheetIndex];
    if (!sheetName) {
      throw new BadRequestException(
        `Sheet at index ${this.sheetIndex} not found.`,
      );
    }

    return workbook.Sheets[sheetName];
  }

  private extractRows(sheet: XLSX.WorkSheet): Record<string, any>[] {
    const rows = XLSX.utils.sheet_to_json<Record<string, any>>(sheet, {
      range: this.headerRow - 1,
      defval: null,
    });

    if (!rows.length) {
      throw new BadRequestException('Excel sheet is empty.');
    }

    return rows;
  }

  private cleanRawRow(row: Record<string, any>): Record<string, any> {
    const cleaned: Record<string, any> = {};

    for (const [key, value] of Object.entries(row)) {
      if (typeof value === 'string') {
        cleaned[key] = value.trim();
      } else {
        cleaned[key] = value;
      }
    }

    return cleaned;
  }
}
