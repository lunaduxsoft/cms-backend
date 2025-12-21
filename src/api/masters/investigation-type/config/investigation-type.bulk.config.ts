import { BulkFieldRule } from 'src/utils/validators/bulk-validator.util';

export interface InvestigationTypeExcelRow {
  action_type: string;
  master_name: string;
  name: string;
  description?: string;
}

export const investigationTypeFieldRules: Record<keyof InvestigationTypeExcelRow, BulkFieldRule> = {
  action_type: {
    required: true,
    validate: (v) =>
      ['INSERT', 'UPDATE'].includes(String(v).toUpperCase())
        ? null
        : 'Must be INSERT or UPDATE',
  },
  master_name: {
    required: true,
    validate: (v) => (v === 'Investigation Type' ? null : 'Must be "Investigation Type"'),
  },
  name: {
    required: true,
    unique: true,
  },
  description: {
    required: false,
  },
};
