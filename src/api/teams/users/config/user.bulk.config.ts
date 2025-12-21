import { BulkFieldRule } from 'src/utils/validators/bulk-validator.util';

export interface excelRow {
  action_type: string;
  master_name: string;
  employee_id: string;
  first_name: string;
  middle_name?: string;
  last_name: string;
  email_id: string;
  country: string;
  mobile_number: string;
  designation: string;
  user_type: string;
  reporting_manager: string;
  timezone: string;
  reference_id?: string;
  roles: string[];
}

export const fieldRules: Record<keyof excelRow, BulkFieldRule> = {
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
      return v === 'User' ? null : 'Must be "User"';
    },
  },
  employee_id: {
    required: true,
    unique: true,
  },
  first_name: {
    required: true,
  },
  middle_name: {
    required: false,
  },
  last_name: {
    required: true,
  },
  email_id: {
    unique: true,
    required: true,
  },
  country: {
    required: true,
  },
  mobile_number: {
    required: true,
  },
  designation: {
    required: true,
  },
  user_type: {
    required: true,
  },
  reporting_manager: {
    required: true,
  },
  timezone: {
    required: true,
  },
  reference_id: {
    required: false,
  },
  roles: {
    required: true,
  },
};
