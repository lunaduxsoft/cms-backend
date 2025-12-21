import {
  ChildModuleType,
  ParentModuleType,
  PermissionKey,
  PermissionType,
} from 'src/constants/enums/permission.enums';

export const permissionsList = [
  {
    parent: ParentModuleType.CASE_MANAGEMENT,
    child: ChildModuleType.FRAUD_CASE_MANAGEMENT,
    actions: [
      {
        type: PermissionType.SELF_CASES,
        key: PermissionKey.CASE_MANAGEMENT_FRAUD_SELF_CASES,
        name: 'View Own Cases',
        description: 'Allows the user to view fraud cases they have created.',
      },
      {
        type: PermissionType.ALL_CASES,
        key: PermissionKey.CASE_MANAGEMENT_FRAUD_ALL_CASES,
        name: 'View All Cases',
        description: 'Allows the user to view all fraud cases in the system.',
      },
      {
        type: PermissionType.CREATE_CASE_QUICK_ADD,
        key: PermissionKey.CASE_MANAGEMENT_FRAUD_CREATE_QUICK_ADD,
        name: 'Quick Add Fraud Case',
        description:
          'Allows the user to create fraud cases using the Quick Add feature.',
      },
      {
        type: PermissionType.VIEW_FORM_TYPES,
        key: PermissionKey.CASE_MANAGEMENT_FRAUD_VIEW_FORM_TYPES,
        name: 'View Assigned Form Types',
        description:
          'Allows the user to view only the form types assigned to them.',
        is_dynamic: true,
      },
      {
        type: PermissionType.WRITE,
        key: PermissionKey.CASE_MANAGEMENT_FRAUD_MANAGE_OWN_GROUP_DOCUMENTS,
        name: 'Manage documents assigned to own group',
        description:
          'Allows the user to upload and view documents assigned to their group.',
      },
      {
        type: PermissionType.WRITE,
        key: PermissionKey.CASE_MANAGEMENT_FRAUD_MANAGE_OTHER_GROUP_DOCUMENTS,
        name: 'Manage documents assigned to other groups',
        description:
          'Allows the user to upload and view documents assigned to other groups.',
        is_dynamic: true,
      },
      {
        type: PermissionType.DELETE,
        key: PermissionKey.CASE_MANAGEMENT_FRAUD_DELETE_OWN_GROUP_DOCUMENTS,
        name: 'Delete documents assigned to own group',
        description:
          'Allows the user to delete documents assigned to their group.',
      },
      {
        type: PermissionType.CONFIGURATION,
        key: PermissionKey.CASE_MANAGEMENT_FRAUD_MANAGE_ALLOW_PAST_ACTION_DATE,
        name: 'Allow Selecting Past Action Dates',
        description:
          'Allows the user to choose a previous date as the action date when managing cases.',
        is_dynamic: true,
      },
      {
        type: PermissionType.WRITE,
        key: PermissionKey.CASE_MANAGEMENT_FRAUD_MANAGE_APPROVE_TAT_EXTENSION_REQUEST,
        name: 'Approve Case Tat Extension Requests',
        description:
          'Allows the user admin rights to approve case tat extension request.',
      },
      {
        type: PermissionType.WRITE,
        key: PermissionKey.CASE_MANAGEMENT_FRAUD_MANAGE_OWN_GROUP_UNASSIGNED_CASES,
        name: 'Manage unassigned cases of own group',
        description: 'Allows the user to assign cases of their own group.',
      },
      {
        type: PermissionType.WRITE,
        key: PermissionKey.CASE_MANAGEMENT_FRAUD_MANAGE_OTHER_GROUP_UNASSIGNED_CASES,
        name: 'Manage unassigned cases of other groups',
        description: 'Allows the user to assign cases of other groups.',
        is_dynamic: true,
      },
      {
        type: PermissionType.UPDATE_CASE,
        key: PermissionKey.CASE_MANAGEMENT_FRAUD_UPDATE_INCIDENT_CATEGORIZATION,
        name: 'Update Incident Categorization',
        description: 'Allows the user to update incident categorization.',
      },
      {
        type: PermissionType.UPDATE_CASE,
        key: PermissionKey.CASE_MANAGEMENT_FRAUD_UPDATE_STAGE_AND_STATUS,
        name: 'Update Case Stage and Status',
        description: 'Allows the user to update case stage and status.',
      },
      {
        type: PermissionType.UPDATE_CASE,
        key: PermissionKey.CASE_MANAGEMENT_FRAUD_UPDATE_INCIDENT_STATUS,
        name: 'Update Incident Status',
        description: 'Allows the user to update incident status.',
      },
      {
        type: PermissionType.WRITE,
        key: PermissionKey.CASE_MANAGEMENT_FRAUD_ALLOW_UNASSIGNED_EDIT,
        name: 'Update Case Even When Unassigned',
        description:
          'Allows the user to edit or manage a case without being assigned to it.',
      },
    ],
  },
  {
    parent: ParentModuleType.CASE_MANAGEMENT,
    child: ChildModuleType.TASKS,
    actions: [
      {
        type: PermissionType.READ,
        key: PermissionKey.CASE_MANAGEMENT_FRAUD_MANAGE_OWN_GROUP_TASKS,
        name: 'View Content of My Dashboard',
        description: 'Allows the user view tasks assigned to his group.',
      },
      {
        type: PermissionType.READ,
        key: PermissionKey.CASE_MANAGEMENT_FRAUD_MANAGE_OTHER_GROUP_TASKS,
        name: 'View Content of Entity Dashboard',
        description: 'Allows the user view tasks assigned to other groups.',
      },
    ],
  },
  {
    parent: ParentModuleType.CASE_MANAGEMENT,
    child: ChildModuleType.DASHBOARD,
    actions: [
      {
        type: PermissionType.READ,
        key: PermissionKey.CASE_MANAGEMENT_FRAUD_MANAGE_MY_DASHBOARD,
        name: 'View Content of My Dashboard',
        description: 'Allows the user view my dashboard.',
      },
      {
        type: PermissionType.READ,
        key: PermissionKey.CASE_MANAGEMENT_FRAUD_MANAGE_ENTITY_DASHBOARD,
        name: 'View Content of Entity Dashboard',
        description: 'Allows the user view entity dashboard.',
      },
      {
        type: PermissionType.READ,
        key: PermissionKey.CASE_MANAGEMENT_FRAUD_MANAGE_ORG_DASHBOARD,
        name: 'View Content of Organization Dashboard',
        description: 'Allows the user view organization dashboard.',
      },
    ],
  },
  {
    parent: ParentModuleType.MODULES,
    child: ChildModuleType.NOTICE,
    actions: [
      {
        type: PermissionType.CONFIGURATION,
        key: PermissionKey.MODULES_NOTICE_CONFIGURATION,
        name: 'Manage Notice Configuration',
        description: 'Allows managing notice configuration.',
      },
      {
        type: PermissionType.WRITE,
        key: PermissionKey.MODULES_NOTICE_WRITE,
        name: 'Manage Notices',
        description: 'Allows creating and updating notices.',
      },
      {
        type: PermissionType.READ,
        key: PermissionKey.MODULES_NOTICE_READ,
        name: 'View Notices',
        description: 'Allows viewing the details of notices.',
      },
      {
        type: PermissionType.DELETE,
        key: PermissionKey.MODULES_NOTICE_DELETE,
        name: 'Delete Notices',
        description: 'Allows deleting notices from the system.',
      },
    ],
  },
  {
    parent: ParentModuleType.MODULES,
    child: ChildModuleType.INVESTIGATION,
    actions: [
      {
        type: PermissionType.CONFIGURATION,
        key: PermissionKey.MODULES_INVESTIGATION_CONFIGURATION,
        name: 'Manage Investigation Configuration',
        description: 'Allows managing investigation configuration.',
      },
      {
        type: PermissionType.WRITE,
        key: PermissionKey.MODULES_INVESTIGATION_WRITE,
        name: 'Manage Investigations',
        description: 'Allows creating and updating investigations.',
      },
      {
        type: PermissionType.READ,
        key: PermissionKey.MODULES_INVESTIGATION_READ,
        name: 'View Investigations',
        description: 'Allows viewing the details of investigations.',
      },
      {
        type: PermissionType.DELETE,
        key: PermissionKey.MODULES_INVESTIGATION_DELETE,
        name: 'Delete Investigations',
        description: 'Allows deleting investigations from the system.',
      },
    ],
  },
  {
    parent: ParentModuleType.MODULES,
    child: ChildModuleType.TASK_LIST,
    actions: [
      {
        type: PermissionType.WRITE,
        key: PermissionKey.MODULES_TASKLIST_WRITE,
        name: 'Manage Tasklist',
        description: 'Allows creating and updating tasklist.',
      },
      {
        type: PermissionType.READ,
        key: PermissionKey.MODULES_TASKLIST_READ,
        name: 'View Tasklist',
        description: 'Allows viewing the details of tasklist.',
      },
      // {
      //   type: PermissionType.DELETE,
      //   key: PermissionKey.MODULES_NOTICE_DELETE,
      //   name: 'Delete Tasklist',
      //   description: 'Allows deleting notices from the system.',
      // },
    ],
  },
  {
    parent: ParentModuleType.TEAMS,
    child: ChildModuleType.USERS,
    actions: [
      {
        type: PermissionType.WRITE,
        key: PermissionKey.TEAMS_USERS_WRITE,
        name: 'Manage Users',
        description: 'Allows creating and updating users.',
      },
      {
        type: PermissionType.READ,
        key: PermissionKey.TEAMS_USERS_READ,
        name: 'View Users',
        description: 'Allows viewing user details.',
      },
      {
        type: PermissionType.DELETE,
        key: PermissionKey.TEAMS_USERS_DELETE,
        name: 'Delete Users',
        description: 'Allows deleting users from the system.',
      },
    ],
  },
  {
    parent: ParentModuleType.TEAMS,
    child: ChildModuleType.ROLES,
    actions: [
      {
        type: PermissionType.WRITE,
        key: PermissionKey.TEAMS_ROLES_WRITE,
        name: 'Manage Roles',
        description: 'Allows creating and updating roles.',
      },
      {
        type: PermissionType.READ,
        key: PermissionKey.TEAMS_ROLES_READ,
        name: 'View Roles',
        description: 'Allows viewing role details.',
      },
      {
        type: PermissionType.DELETE,
        key: PermissionKey.TEAMS_ROLES_DELETE,
        name: 'Delete Roles',
        description: 'Allows deleting roles from the system.',
      },
    ],
  },
  {
    parent: ParentModuleType.TEAMS,
    child: ChildModuleType.GROUPS,
    actions: [
      {
        type: PermissionType.WRITE,
        key: PermissionKey.TEAMS_GROUPS_WRITE,
        name: 'Manage Groups',
        description: 'Allows creating and updating groups.',
      },
      {
        type: PermissionType.READ,
        key: PermissionKey.TEAMS_GROUPS_READ,
        name: 'View Groups',
        description: 'Allows viewing group details.',
      },
      {
        type: PermissionType.DELETE,
        key: PermissionKey.TEAMS_GROUPS_DELETE,
        name: 'Delete Groups',
        description: 'Allows deleting groups from the system.',
      },
    ],
  },
  {
    parent: ParentModuleType.AUTOMATION,
    child: ChildModuleType.FORM_RULES,
    actions: [
      {
        type: PermissionType.WRITE,
        key: PermissionKey.AUTOMATION_FORM_RULES_WRITE,
        name: 'Manage Form Rules',
        description: 'Allows creating and updating form rules.',
      },
      {
        type: PermissionType.READ,
        key: PermissionKey.AUTOMATION_FORM_RULES_READ,
        name: 'View Form Rules',
        description: 'Allows viewing form rules.',
      },
      {
        type: PermissionType.DELETE,
        key: PermissionKey.AUTOMATION_FORM_RULES_DELETE,
        name: 'Delete Form Rules',
        description: 'Allows deleting form rules from the system.',
      },
    ],
  },
  {
    parent: ParentModuleType.AUTOMATION,
    child: ChildModuleType.ENTITY_HIERARCHY,
    actions: [
      {
        type: PermissionType.WRITE,
        key: PermissionKey.AUTOMATION_ENTITY_HIERARCHY_WRITE,
        name: 'Manage Entity Hierarchy',
        description: 'Allows creating and updating the entity hierarchy.',
      },
      {
        type: PermissionType.READ,
        key: PermissionKey.AUTOMATION_ENTITY_HIERARCHY_READ,
        name: 'View Entity Hierarchy',
        description: 'Allows viewing the entity hierarchy.',
      },
      {
        type: PermissionType.DELETE,
        key: PermissionKey.AUTOMATION_ENTITY_HIERARCHY_DELETE,
        name: 'Delete Entity Hierarchy',
        description: 'Allows deleting the entity hierarchy from the system.',
      },
    ],
  },
  {
    parent: ParentModuleType.AUTOMATION,
    child: ChildModuleType.FRAUD_WORKFLOW,
    actions: [
      {
        type: PermissionType.WRITE,
        key: PermissionKey.AUTOMATION_FRAUD_WORKFLOW_WRITE,
        name: 'Manage Fraud Workflows',
        description: 'Allows creating and updating fraud workflows.',
      },
      {
        type: PermissionType.READ,
        key: PermissionKey.AUTOMATION_FRAUD_WORKFLOW_READ,
        name: 'View Fraud Workflows',
        description: 'Allows viewing fraud workflows.',
      },
      {
        type: PermissionType.DELETE,
        key: PermissionKey.AUTOMATION_FRAUD_WORKFLOW_DELETE,
        name: 'Delete Fraud Workflows',
        description: 'Allows deleting fraud workflows from the system.',
      },
    ],
  },
  {
    parent: ParentModuleType.AUTOMATION,
    child: ChildModuleType.CASE_WORKFLOW,
    actions: [
      {
        type: PermissionType.WRITE,
        key: PermissionKey.AUTOMATION_CASE_WORKFLOW_WRITE,
        name: 'Manage Case Workflows',
        description: 'Allows creating and updating case workflows.',
      },
      {
        type: PermissionType.READ,
        key: PermissionKey.AUTOMATION_CASE_WORKFLOW_READ,
        name: 'View Case Workflows',
        description: 'Allows viewing case workflows.',
      },
      {
        type: PermissionType.DELETE,
        key: PermissionKey.AUTOMATION_CASE_WORKFLOW_DELETE,
        name: 'Delete Case Workflows',
        description: 'Allows deleting case workflows from the system.',
      },
    ],
  },
  {
    parent: ParentModuleType.MASTER,
    child: ChildModuleType.FORMS_AND_FIELDS,
    actions: [
      {
        type: PermissionType.WRITE,
        key: PermissionKey.MASTERS_FORMS_AND_FIELDS_WRITE,
        name: 'Manage Forms and Fields',
        description:
          'Allows creating and updating form and field configurations.',
      },
      {
        type: PermissionType.READ,
        key: PermissionKey.MASTERS_FORMS_AND_FIELDS_READ,
        name: 'View Forms and Fields',
        description: 'Allows viewing form and field configurations.',
      },
      {
        type: PermissionType.DELETE,
        key: PermissionKey.MASTERS_FORMS_AND_FIELDS_DELETE,
        name: 'Delete Forms and Fields',
        description:
          'Allows deleting form and field configurations from the system.',
      },
    ],
  },
  {
    parent: ParentModuleType.MASTER,
    child: ChildModuleType.PRODUCT_TYPE,
    actions: [
      {
        type: PermissionType.WRITE,
        key: PermissionKey.MASTERS_PRODUCT_TYPE_WRITE,
        name: 'Manage Product Types',
        description:
          'Allows creating and updating product type configurations.',
      },
      {
        type: PermissionType.READ,
        key: PermissionKey.MASTERS_PRODUCT_TYPE_READ,
        name: 'View Product Types',
        description: 'Allows viewing product type configurations.',
      },
      {
        type: PermissionType.DELETE,
        key: PermissionKey.MASTERS_PRODUCT_TYPE_DELETE,
        name: 'Delete Product Types',
        description:
          'Allows deleting product type configurations from the system.',
      },
    ],
  },
  {
    parent: ParentModuleType.MASTER,
    child: ChildModuleType.MASTER_LIST,
    actions: [
      {
        type: PermissionType.WRITE,
        key: PermissionKey.MASTERS_MASTER_LIST_WRITE,
        name: 'Manage Master List',
        description: 'Allows creating and updating master list configurations.',
      },
      {
        type: PermissionType.READ,
        key: PermissionKey.MASTERS_MASTER_LIST_READ,
        name: 'View Master List',
        description: 'Allows viewing master list configurations.',
      },
      {
        type: PermissionType.DELETE,
        key: PermissionKey.MASTERS_MASTER_LIST_DELETE,
        name: 'Delete Master List',
        description:
          'Allows deleting master list configurations from the system.',
      },
    ],
  },
  {
    parent: ParentModuleType.EMAIL,
    child: ChildModuleType.TEMPLATES,
    actions: [
      {
        type: PermissionType.WRITE,
        key: PermissionKey.EMAIL_TEMPLATES_WRITE,
        name: 'Manage Email Templates',
        description: 'Allows creating and updating email templates.',
      },
      {
        type: PermissionType.READ,
        key: PermissionKey.EMAIL_TEMPLATES_READ,
        name: 'View Email Templates',
        description: 'Allows viewing email templates.',
      },
      {
        type: PermissionType.DELETE,
        key: PermissionKey.EMAIL_TEMPLATES_DELETE,
        name: 'Delete Email Templates',
        description: 'Allows deleting email templates from the system.',
      },
    ],
  },
  {
    parent: ParentModuleType.EMAIL,
    child: ChildModuleType.LOGS,
    actions: [
      {
        type: PermissionType.READ,
        key: PermissionKey.EMAIL_LOGS_READ,
        name: 'View Email Logs',
        description: 'Allows viewing email log records.',
      },
    ],
  },
  {
    parent: ParentModuleType.DATA,
    child: ChildModuleType.REPORT_BUILDER,
    actions: [
      {
        type: PermissionType.WRITE,
        key: PermissionKey.DATA_REPORT_BUILDER_WRITE,
        name: 'Create Reports',
        description: 'Allows creating custom reports using the report builder.',
      },
    ],
  },
  {
    parent: ParentModuleType.REQUEST_MANAGEMENT,
    child: ChildModuleType.REQUEST_MANAGEMENT,
    actions: [
      {
        type: PermissionType.WRITE,
        key: PermissionKey.REQUEST_MANAGEMENT_REQUEST_SUBMIT_REQUESTS,
        name: 'Submit Requests',
        description: 'Allows the user to submit requests.',
      },
      {
        type: PermissionType.READ,
        key: PermissionKey.REQUEST_MANAGEMENT_REQUEST_VIEW_SUBMISSIONS,
        name: 'View Own Submissions',
        description: 'Allows the user to view submissions created by them.',
      },
      {
        type: PermissionType.READ,
        key: PermissionKey.REQUEST_MANAGEMENT_REQUEST_VIEW_OWN_APPROVALS,
        name: 'View Own Approvals',
        description: 'Allows the user to view approvals assigned to them.',
      },
      {
        type: PermissionType.VIEW_FORM_TYPES,
        key: PermissionKey.REQUEST_MANAGEMENT_REQUEST_VIEW_ALL_APPROVALS,
        name: 'View All Approvals',
        description: 'Allows the user to view all approvals.',
      },
      {
        type: PermissionType.VIEW_FORM_TYPES,
        key: PermissionKey.REQUEST_MANAGEMENT_REQUEST_VIEW_ALL_REQUESTS,
        name: 'View All Requests',
        description: 'Allows the user to view all requests.',
      },
    ],
  },
];
