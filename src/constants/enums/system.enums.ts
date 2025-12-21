export enum ProductKey {
  FRAUD_SENTINEL = 'FRAUD_SENTINEL',
  REQUEST_MANAGEMENT = 'REQUEST_MANAGEMENT',
  WHISTLE_SENTINEL = 'WHISTLE_SENTINEL',
}

export enum ClientInfrastructure {
  CLOUD = 'CLOUD',
  ON_PREMISE = 'ON PREMISE',
}

export enum ClientStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  TRIAL = 'TRIAL',
}

export enum UserType {
  INTERNAL = 'INTERNAL',
  EXTERNAL = 'EXTERNAL',
}

export enum EncryptionApproach {
  STANDARD = 'STANDARD',
}

export enum UserInviteStatus {
  INVITE_SENT = 'INVITE_SENT',
  INVITE_RESENT = 'INVITE_RESENT',
  INVITE_NOT_SENT = 'INVITE_NOT_SENT',
  SIGNED_UP = 'SIGNED_UP',
  INVITE_EXPIRED = 'INVITE_EXPIRED',
}

export enum ReportDBFields {
  CREATED_AT = 'created_at',
  UPDATED_AT = 'updated_at',
  PRODUCT_TYPE = 'product_type_id',
  FRAUD_NATURE = 'incident_categorization_id',
  GROUP = 'assigned_group_id',
  USER = 'assigned_user_id',
  CASE_STATUS = 'case_status_id',
  IS_ACTIVE = 'is_active',
  CREATED_BY = 'created_by',
}

export enum ReportStatus {
  PENDING = 'PENDING',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED',
}

export enum EmailTemplateType {
  INVITE_SEND = 'INVITE_SEND',
  INVITE_RESEND = 'INVITE_RESEND',
  PASSWORD_RESET = 'PASSWORD_RESET',
  PASSWORD_CHANGED = 'PASSWORD_CHANGED',
}

export enum CommonPlaceholder {
  APP_URL = 'APP_URL',
  CLIENT_NAME = 'CLIENT_NAME',
  CLIENT_LOGO = 'CLIENT_LOGO',
  RECIPIENT_NAME = 'RECIPIENT_NAME',
  RECIPIENT_EMAIL = 'RECIPIENT_EMAIL',
}

export enum UrlPlaceholder {
  URL = 'URL',
}

export enum EmailStatus {
  PENDING = 'PENDING',
  SENT = 'SENT',
  FAILED = 'FAILED',
  BOUNCED = 'BOUNCED',
}

export enum ApplicationType {
  FRAUD_SENTINEL = 'FRAUD_SENTINEL',
  WHISTLE_SENTINEL = 'WHISTLE_SENTINEL',
}

export enum BulkUploadEntityType {
  CASE = 'CASE',
  USER = 'USER',
  FORM_SUBMISSION = 'FORM_SUBMISSION',
}

export enum BulkUploadActionType {
  CREATE = 'CREATE',
  UPLOAD = 'UPLOAD',
}

export enum TaskStatus {
  NEW = 'NEW',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
}

export enum NotificationActionType {
  EMAIL = 'EMAIL',
  SYSTEM_NOTIFICATION = 'SYSTEM_NOTIFICATION',
}

export enum FilterType {
  CASE = 'CASE',
  ENTITY_HIERARCHY = 'ENTITY_HIERARCHY',
  REQUEST = 'REQUEST',
  SUBMITTER = 'SUBMITTER',
  APPROVER = 'APPROVER',
}
