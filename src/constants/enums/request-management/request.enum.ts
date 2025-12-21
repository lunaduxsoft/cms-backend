export enum ApproverType {
  SUBMITTER = 'SUBMITTER',
  MANUAL = 'MANUAL',
  REPORTING_MANAGER = 'REPORTING_MANAGER',
  DEPARTMENT_HEAD = 'DEPARTMENT_HEAD',
}

export enum RequestTabFilter {
  Submissions = 'Submissions',
  Approvals = 'Approvals',
  AllRequests = 'AllRequests',
  MyPendingApproval = 'MyPendingApproval',
}

export enum RequestStatus {
  UNSUBMITTED = 'UNSUBMITTED',
  APPROVED = 'APPROVED',
  SENT_BACK = 'SENT_BACK',
  RECALLED = 'RECALLED',
  AWAITING_APPROVAL = 'AWAITING_APPROVAL',
  COMPLETED_NOT_MANUFACTURE = 'COMPLETED_NOT_MANUFACTURE',
  COMPLETED = 'COMPLETED',
}

export enum ApprovalLevelCta {
  SUBMIT = 'SUBMIT',
  RECALL = 'RECALL',
  SUBMIT_RECALLED = 'SUBMIT_RECALLED',
  SEND_BACK_TO_SUBMITTER = 'SEND_BACK_TO_SUBMITTER',
  APPROVE_AND_FORWARD = 'APPROVE_AND_FORWARD',
  APPROVE = 'APPROVE',
}

export enum RequestDocumentType {
  ORIGINAL = 'ORIGINAL',
  EDITED = 'EDITED',
  FINALISED = 'FINALISED',
}

export enum RequestAssignmentType {
  SUBMITTER = 'SUBMITTER',
  APPROVER = 'APPROVER',
}

export enum RequestFilterType {
  REQUEST = 'REQUEST',
  SUBMITTER = 'SUBMITTER',
  APPROVER = 'APPROVER',
}
