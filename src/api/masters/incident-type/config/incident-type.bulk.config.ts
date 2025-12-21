import { BulkFieldRule } from 'src/utils/validators/bulk-validator.util';

export interface IncidentTypeExcelRow {
  action_type: string;
  master_name: string;
  name: string;
  description?: string;
}

export const incidentTypeFieldRules: Record<keyof IncidentTypeExcelRow, BulkFieldRule> = {
  action_type: {
    required: true,
    validate: (v) =>
      ['INSERT', 'UPDATE'].includes(String(v).toUpperCase())
        ? null
        : 'Must be INSERT or UPDATE',
  },
  master_name: {
    required: true,
    validate: (v) => (v === 'Incident Type' ? null : 'Must be "Incident Type"'),
  },
  name: {
    required: true,
    unique: true,
  },
  description: {
    required: false,
  },
};
