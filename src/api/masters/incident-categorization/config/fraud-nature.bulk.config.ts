import { BulkFieldRule } from 'src/utils/validators/bulk-validator.util';

export interface FraudNatureExcelRow {
  action_type: string;
  master_name: string;
  name: string;
  description?: string;
}

export const incidentCategorizationFieldRules: Record<
  keyof FraudNatureExcelRow,
  BulkFieldRule
> = {
  action_type: {
    required: true,
    validate: (v) => {
      return ['INSERT', 'UPDATE'].includes(String(v).toUpperCase())
        ? null
        : 'Must be INSERT or UPDATE';
    },
  },
  master_name: {
    required: true,
    validate: (v) => {
      return v === 'Group' ? null : 'Must be "Group"';
    },
  },
  name: {
    required: true,
    unique: true,
  },
  description: {
    required: false,
  },
};
