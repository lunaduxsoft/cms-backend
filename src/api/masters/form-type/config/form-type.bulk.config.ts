import { BulkFieldRule } from 'src/utils/validators/bulk-validator.util';

export interface FormTypeExcelRow {
  action_type: string;
  master_name: string;
  name: string;
  description?: string;
}

export const formTypeFieldRules: Record<keyof FormTypeExcelRow, BulkFieldRule> = {
  action_type: {
    required: true,
    validate: (v) =>
      ['INSERT', 'UPDATE'].includes(String(v).toUpperCase())
        ? null
        : 'Must be INSERT or UPDATE',
  },
  master_name: {
    required: true,
    validate: (v) => (v === 'Form Type' ? null : 'Must be "Form Type"'),
  },
  name: {
    required: true,
    unique: true,
  },
  description: {
    required: false,
  },
};
