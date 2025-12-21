import { FieldType } from 'src/constants/enums/form-fields.enum';
import { FormFieldBulkUploadRowDto } from '../dto/form-field-bulk-upload.dto';

export function formFieldPreprocessRow(row: FormFieldBulkUploadRowDto) {
  const viewAccess: string[] = [];
  const editAccess: string[] = [];

  const cleanedRow: Record<string, any> = {};
  const validFieldTypes = Object.values(FieldType);

  for (const [key, value] of Object.entries(row)) {
    const trimmedValue = value?.toString().trim();
    if (!trimmedValue) continue;

    const lowerKey = key.toLowerCase();

    if (lowerKey.startsWith('view_access')) {
      viewAccess.push(trimmedValue);
    } else if (lowerKey.startsWith('edit_access')) {
      editAccess.push(trimmedValue);
    } else if (lowerKey === 'type') {
      // Normalize and validate type against FieldType enum
      const normalized = trimmedValue.toUpperCase();
      const matched = validFieldTypes.find(
        (v) => v.toUpperCase() === normalized,
      );
      cleanedRow[key] = matched ?? trimmedValue; // fallback to raw if invalid
    } else {
      cleanedRow[key] = trimmedValue;
    }
  }

  return {
    ...cleanedRow,
    view_access: viewAccess,
    edit_access: editAccess,
  } as FormFieldBulkUploadRowDto;
}
