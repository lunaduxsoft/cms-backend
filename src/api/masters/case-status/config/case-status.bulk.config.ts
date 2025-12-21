import { BulkFieldRule } from 'src/utils/validators/bulk-validator.util';

export interface CaseStatusExcelRow {
  action_type: string;
  master_name: string;
  name: string;
  description?: string;
}

export const statusFieldRules: Record<keyof CaseStatusExcelRow, BulkFieldRule> =
  {
    action_type: {
      required: true,
      validate: (v) =>
        ['INSERT', 'UPDATE'].includes(String(v).toUpperCase())
          ? null
          : 'Must be INSERT or UPDATE',
    },
    master_name: {
      required: true,
      validate: (v) => (v === 'Status' ? null : 'Must be "Status"'),
    },
    name: {
      required: true,
      unique: true,
    },
    description: {
      required: false,
    },
  };
