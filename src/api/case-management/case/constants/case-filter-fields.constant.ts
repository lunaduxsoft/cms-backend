import { FieldType } from 'src/constants/enums/form-fields.enum';

export const CaseFilterFields = [
  { name: 'created_at', type: FieldType.DATE, api_key: 'created_at' },
  { name: 'updated_at', type: FieldType.DATE, api_key: 'updated_at' },
  {
    name: 'product_type_id',
    type: FieldType.DROPDOWN_SINGLE,
    foreign_key: true,
    reference: 'product_type',
    selectKey: ['id', 'name', 'is_active'],
    api_key: 'product_type_id',
  },
  {
    name: 'incident_categorization_id',
    type: FieldType.DROPDOWN_SINGLE,
    foreign_key: true,
    reference: 'incident_categorization',
    selectKey: ['id', 'name', 'is_active'],
    api_key: 'incident_categorization_id',
  },
  {
    name: 'group',
    type: FieldType.DROPDOWN_SINGLE,
    foreign_key: true,
    reference: 'group',
    selectKey: ['id', 'name', 'is_active'],
    api_key: 'assigned_group_id',
  },
  {
    name: 'user',
    type: FieldType.DROPDOWN_SINGLE,
    foreign_key: true,
    reference: 'user',
    selectKey: ['id', 'first_name', 'middle_name', 'last_name', 'is_active'],
    api_key: 'assigned_user_id',
  },
  {
    name: 'case_status',
    type: FieldType.DROPDOWN_SINGLE,
    foreign_key: true,
    reference: 'case_status',
    labelKey: 'name',
    selectKey: ['id', 'name', 'is_active'],
    api_key: 'case_status_id',
  },
];
