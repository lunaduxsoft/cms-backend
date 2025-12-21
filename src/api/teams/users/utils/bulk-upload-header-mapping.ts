import { UserBulkUploadRowDto } from '../dto/user-bulk-upload.dto';

export const USER_BULK_UPLOAD_HEADER_MAP: Record<
  string,
  keyof UserBulkUploadRowDto
> = {
  'Employee ID': 'employee_id',
  'Reference ID': 'reference_id',
  'First Name': 'first_name',
  'Middle Name': 'middle_name',
  'Last Name': 'last_name',
  Email: 'email_id',
  'Mobile Number': 'mobile_number',
  Designation: 'designation',
  'User Type': 'user_type',
  'Reporting Manager': 'reporting_manager',
  Country: 'country',
  Timezone: 'timezone',
  Roles: 'roles',
  'Action Type': 'action_type',
};
