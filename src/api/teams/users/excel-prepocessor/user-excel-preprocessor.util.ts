import { UserBulkUploadRowDto } from '../dto/user-bulk-upload.dto';
import { USER_BULK_UPLOAD_HEADER_MAP } from '../utils/bulk-upload-header-mapping';

export const userPreprocessor = (
  rawRow: Record<string, any>,
): UserBulkUploadRowDto => {
  const mappedRow: any = {};

  for (const [rawHeader, value] of Object.entries(rawRow)) {
    const internalKey = USER_BULK_UPLOAD_HEADER_MAP[rawHeader];
    if (internalKey) {
      mappedRow[internalKey] = value;
    }
  }
  if (typeof mappedRow.roles === 'string') {
    mappedRow.roles = mappedRow.roles
      .split(',')
      .map((r) => r.trim())
      .filter((r) => r.length > 0);
  }

  return mappedRow;
};
