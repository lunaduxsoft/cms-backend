import { BulkFieldRule } from 'src/utils/validators/bulk-validator.util';

export interface ActionTypeExcelRow {
  action_type: string;
  master_name: string;
  name: string;
  description?: string;
}

export const actionTypeFieldRules: Record<keyof ActionTypeExcelRow, BulkFieldRule> = {
  action_type: {
    required: true,
    validate: (v) =>
      ['INSERT', 'UPDATE'].includes(String(v).toUpperCase())
        ? null
        : 'Must be INSERT or UPDATE',
  },
  master_name: {
    required: true,
    validate: (v) => (v === 'Action Type' ? null : 'Must be "Action Type"'),
  },
  name: {
    required: true,
    unique: true,
  },
  description: {
    required: false,
  },
};
