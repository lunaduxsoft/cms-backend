export enum ConstraintType {
  FORM_TYPE = 'FORM_TYPE',
  GROUP = 'GROUP',
}

export enum ParentModuleType {
  CASE_MANAGEMENT = 'CASE_MANAGEMENT',
  REQUEST_MANAGEMENT = 'REQUEST_MANAGEMENT',
  MODULES = 'MODULES',
  TEAMS = 'TEAMS',
  AUTOMATION = 'AUTOMATION',
  MASTER = 'MASTER',
  EMAIL = 'EMAIL',
  DATA = 'DATA',
}

export enum ChildModuleType {
  FRAUD_CASE_MANAGEMENT = 'FRAUD_CASE_MANAGEMENT',
  REQUEST_MANAGEMENT = 'REQUEST_MANAGEMENT',
  DASHBOARD = 'DASHBOARD',
  NOTICE = 'NOTICE',
  INVESTIGATION = 'INVESTIGATION',
  TASKS = 'TASKS',
  TASK_LIST = 'TASK_LIST',
  USERS = 'USERS',
  ROLES = 'ROLES',
  GROUPS = 'GROUPS',
  FORM_RULES = 'FORM_RULES',
  ENTITY_HIERARCHY = 'ENTITY_HIERARCHY',
  FRAUD_WORKFLOW = 'FRAUD_WORKFLOW',
  CASE_WORKFLOW = 'CASE_WORKFLOW',
  FORMS_AND_FIELDS = 'FORMS_AND_FIELDS',
  PRODUCT_TYPE = 'PRODUCT_TYPE',
  MASTER_LIST = 'MASTER_LIST',
  TEMPLATES = 'TEMPLATES',
  LOGS = 'LOGS',
  REPORT_BUILDER = 'REPORT_BUILDER',
}

export enum PermissionType {
  REQUESTS = 'REQUESTS',
  SELF_CASES = 'SELF_CASES',
  ALL_CASES = 'ALL_CASES',
  CREATE_CASE_QUICK_ADD = 'CREATE_CASE_QUICK_ADD',
  UPDATE_CASE = 'UPDATE_CASE',
  VIEW_FORM_TYPES = 'VIEW_FORM_TYPES',
  CONFIGURATION = 'CONFIGURATION',
  WRITE = 'WRITE',
  READ = 'READ',
  DELETE = 'DELETE',
}

export enum PermissionKey {
  // Case Management - Fraud Case Management
  CASE_MANAGEMENT_FRAUD_SELF_CASES = 'case_management.fraud_case_management.self_cases',
  CASE_MANAGEMENT_FRAUD_ALL_CASES = 'case_management.fraud_case_management.all_cases',
  CASE_MANAGEMENT_FRAUD_CREATE_QUICK_ADD = 'case_management.fraud_case_management.create_quick_add',
  CASE_MANAGEMENT_FRAUD_UPDATE_STAGE_AND_STATUS = 'case_management.fraud_case_management.update_stage_and_status',
  CASE_MANAGEMENT_FRAUD_UPDATE_INCIDENT_CATEGORIZATION = 'case_management.fraud_case_management.update_incident_categorization',
  CASE_MANAGEMENT_FRAUD_UPDATE_INCIDENT_STATUS = 'case_management.fraud_case_management.update_incident_status',
  CASE_MANAGEMENT_FRAUD_VIEW_FORM_TYPES = 'case_management.fraud_case_management.view_form_types',
  CASE_MANAGEMENT_FRAUD_ALLOW_UNASSIGNED_EDIT = 'case_management.fraud_case_management.allow_unassigned_edit',

  //Dashboard
  CASE_MANAGEMENT_FRAUD_MANAGE_MY_DASHBOARD = 'case_management.fraud_case_management.manage_my_dashboard',
  CASE_MANAGEMENT_FRAUD_MANAGE_ENTITY_DASHBOARD = 'case_management.fraud_case_management.manage_entity_dashboard',
  CASE_MANAGEMENT_FRAUD_MANAGE_ORG_DASHBOARD = 'case_management.fraud_case_management.manage_org_dashboard',

  //Assign Case
  CASE_MANAGEMENT_FRAUD_MANAGE_OWN_GROUP_UNASSIGNED_CASES = 'case_management.fraud_case_management.manage_own_group_unassigned_cases',
  CASE_MANAGEMENT_FRAUD_MANAGE_OTHER_GROUP_UNASSIGNED_CASES = 'case_management.fraud_case_management.manage_other_group_unassigned_cases',

  // Case Tat
  CASE_MANAGEMENT_FRAUD_MANAGE_ALLOW_PAST_ACTION_DATE = 'case_management.fraud_case_management.allow_past_action_date',
  CASE_MANAGEMENT_FRAUD_MANAGE_APPROVE_TAT_EXTENSION_REQUEST = 'case_management.fraud_case_management.approve_tat_extension_request',

  // Case Documents - View and Upload
  CASE_MANAGEMENT_FRAUD_MANAGE_OWN_GROUP_DOCUMENTS = 'case_management.fraud_case_management.manage_own_group_documents',
  CASE_MANAGEMENT_FRAUD_MANAGE_OTHER_GROUP_DOCUMENTS = 'case_management.fraud_case_management.manage_other_group_documents',

  // Case Documents - Delete
  CASE_MANAGEMENT_FRAUD_DELETE_OWN_GROUP_DOCUMENTS = 'case_management.fraud_case_management.delete_own_group_documents',
  CASE_MANAGEMENT_FRAUD_DELETE_OTHER_GROUP_DOCUMENTS = 'case_management.fraud_case_management.delete_other_group_documents',

  //Assign Case
  CASE_MANAGEMENT_FRAUD_MANAGE_OWN_GROUP_TASKS = 'case_management.fraud_case_management.manage_own_group_tasks',
  CASE_MANAGEMENT_FRAUD_MANAGE_OTHER_GROUP_TASKS = 'case_management.fraud_case_management.manage_other_group_tasks',

  // Module - Notice
  MODULES_NOTICE_CONFIGURATION = 'modules.notice.configuration',
  MODULES_NOTICE_WRITE = 'modules.notice.write',
  MODULES_NOTICE_READ = 'modules.notice.read',
  MODULES_NOTICE_DELETE = 'modules.notice.delete',

  // Module - Investigation
  MODULES_INVESTIGATION_CONFIGURATION = 'modules.investigation.configuration',
  MODULES_INVESTIGATION_WRITE = 'modules.investigation.write',
  MODULES_INVESTIGATION_READ = 'modules.investigation.read',
  MODULES_INVESTIGATION_DELETE = 'modules.investigation.delete',

  // Module - TaskList
  MODULES_TASKLIST_WRITE = 'modules.tasklist.write',
  MODULES_TASKLIST_READ = 'modules.tasklist.read',
  MODULES_TASKLIST_DELETE = 'modules.tasklist.delete',

  // Teams - Users
  TEAMS_USERS_WRITE = 'teams.users.write',
  TEAMS_USERS_READ = 'teams.users.read',
  TEAMS_USERS_DELETE = 'teams.users.delete',

  // Teams - Roles
  TEAMS_ROLES_WRITE = 'teams.roles.write',
  TEAMS_ROLES_READ = 'teams.roles.read',
  TEAMS_ROLES_DELETE = 'teams.roles.delete',

  // Teams - Groups
  TEAMS_GROUPS_WRITE = 'teams.groups.write',
  TEAMS_GROUPS_READ = 'teams.groups.read',
  TEAMS_GROUPS_DELETE = 'teams.groups.delete',

  // Automation - Form Rules
  AUTOMATION_FORM_RULES_WRITE = 'automation.form_rules.write',
  AUTOMATION_FORM_RULES_READ = 'automation.form_rules.read',
  AUTOMATION_FORM_RULES_DELETE = 'automation.form_rules.delete',

  // Automation - Entity Hierarchy
  AUTOMATION_ENTITY_HIERARCHY_WRITE = 'automation.entity_hierarchy.write',
  AUTOMATION_ENTITY_HIERARCHY_READ = 'automation.entity_hierarchy.read',
  AUTOMATION_ENTITY_HIERARCHY_DELETE = 'automation.entity_hierarchy.delete',

  // Automation - Fraud Workflow
  AUTOMATION_FRAUD_WORKFLOW_WRITE = 'automation.fraud_workflow.write',
  AUTOMATION_FRAUD_WORKFLOW_READ = 'automation.fraud_workflow.read',
  AUTOMATION_FRAUD_WORKFLOW_DELETE = 'automation.fraud_workflow.delete',

  // Automation - Case Workflow
  AUTOMATION_CASE_WORKFLOW_WRITE = 'automation.case_workflow.write',
  AUTOMATION_CASE_WORKFLOW_READ = 'automation.case_workflow.read',
  AUTOMATION_CASE_WORKFLOW_DELETE = 'automation.case_workflow.delete',

  // Masters - Forms and Fields
  MASTERS_FORMS_AND_FIELDS_WRITE = 'masters.forms_and_fields.write',
  MASTERS_FORMS_AND_FIELDS_READ = 'masters.forms_and_fields.read',
  MASTERS_FORMS_AND_FIELDS_DELETE = 'masters.forms_and_fields.delete',

  // Masters - Product Type
  MASTERS_PRODUCT_TYPE_WRITE = 'masters.product_type.write',
  MASTERS_PRODUCT_TYPE_READ = 'masters.product_type.read',
  MASTERS_PRODUCT_TYPE_DELETE = 'masters.product_type.delete',

  // Masters - Master List
  MASTERS_MASTER_LIST_WRITE = 'masters.master_list.write',
  MASTERS_MASTER_LIST_READ = 'masters.master_list.read',
  MASTERS_MASTER_LIST_DELETE = 'masters.master_list.delete',

  // Email - Templates
  EMAIL_TEMPLATES_WRITE = 'email.templates.write',
  EMAIL_TEMPLATES_READ = 'email.templates.read',
  EMAIL_TEMPLATES_DELETE = 'email.templates.delete',

  // Email - Logs
  EMAIL_LOGS_READ = 'email.logs.read',

  // Data - Report Builder
  DATA_REPORT_BUILDER_WRITE = 'data.report_builder.write',

  //REQUEST MANAGEMENT
  REQUEST_MANAGEMENT_REQUEST_SUBMIT_REQUESTS = 'request_management.request_management.submit_requests',
  REQUEST_MANAGEMENT_REQUEST_VIEW_SUBMISSIONS = 'request_management.request_management.view_submissions',
  REQUEST_MANAGEMENT_REQUEST_VIEW_OWN_APPROVALS = 'request_management.request_management.view_own_approvals',
  REQUEST_MANAGEMENT_REQUEST_VIEW_ALL_APPROVALS = 'request_management.request_management.view_all_approvals',
  REQUEST_MANAGEMENT_REQUEST_VIEW_ALL_REQUESTS = 'request_management.request_management.view_all_requests',
}
