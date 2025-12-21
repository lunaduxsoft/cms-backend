import { FieldType } from 'src/constants/enums/form-fields.enum';

export const RequestFilterFields = [
  { name: 'created_at', type: FieldType.DATE, api_key: 'created_at' },
  { name: 'updated_at', type: FieldType.DATE, api_key: 'updated_at' },
  {
    name: 'form_type_id',
    type: FieldType.DROPDOWN_SINGLE,
    foreign_key: true,
    reference: 'form_type',
    selectKey: ['id', 'name', 'is_active'],
    api_key: 'form_type_id',
  },
  {
    name: 'submittor',
    type: FieldType.DROPDOWN_SINGLE,
    foreign_key: true,
    reference: 'submittor',
    selectKey: ['id', 'first_name', 'middle_name', 'last_name', 'is_active'],
    api_key: 'request_assignment.assigned_user_id',
  },
  {
    name: 'approver',
    type: FieldType.DROPDOWN_SINGLE,
    foreign_key: true,
    reference: 'approver',
    selectKey: ['id', 'first_name', 'middle_name', 'last_name', 'is_active'],
    api_key: 'request_assignment.assigned_user_id',
  },
  {
    name: 'status',
    type: FieldType.DROPDOWN_SINGLE,
    api_key: 'status',
  },
];
