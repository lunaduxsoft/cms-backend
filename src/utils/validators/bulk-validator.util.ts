export interface BulkFieldRule {
  required?: boolean;
  unique?: boolean;
  validate?: (value: any) => string | null; // return error string if invalid
}
export class BulkValidatorUtil {
  static validateRows<T>(
    rows: T[],
    fieldRules: Record<string, BulkFieldRule>,
  ): { validRows: T[]; errors: string[] } {
    const errors: string[] = [];
    const seen: Record<string, Set<any>> = {};
    const validRows: T[] = [];

    // Track uniqueness
    for (const field of Object.keys(fieldRules)) {
      if (fieldRules[field].unique) {
        seen[field] = new Set();
      }
    }

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = i + 2;
      const rowErrors: string[] = [];

      for (const [field, rule] of Object.entries(fieldRules)) {
        const value = row[field];

        // Required check
        if (
          rule.required &&
          (value === undefined || value === null || value === '')
        ) {
          rowErrors.push(`Row ${rowNum}: "${field}" is required.`);
        }

        // Unique check
        if (rule.unique && value !== null) {
          if (seen[field].has(value)) {
            rowErrors.push(
              `Row ${rowNum}: Duplicate value "${value}" in "${field}".`,
            );
          } else {
            seen[field].add(value);
          }
        }

        // Custom validate()
        if (rule.validate) {
          const err = rule.validate(value);
          if (err) rowErrors.push(`Row ${rowNum}: "${field}" - ${err}`);
        }
      }

      if (rowErrors.length) {
        errors.push(...rowErrors);
      } else {
        validRows.push(row);
      }
    }

    return { validRows, errors };
  }
}
