import { Module } from '@nestjs/common';
import { ClientSetupModule } from './client-setup/client-setup.module';
import { AuthModule } from './auth/auth.module';
import { TenantModule } from './multi-tenancy/tenant.module';
import { InviteUserModule } from './auth-user-invite/invite-user.module';
import { SetPasswordModule } from './auth-set-password/set-password.module';
import { TagModule } from './masters/tag/tag.module';
import { CaseStatusModule } from './masters/case-status/case-status.module';
import { PriorityModule } from './masters/priority/priority.module';
import { IncidentTypeModule } from './masters/incident-type/incident-type.module';
import { FieldModule } from './forms-and-fields/fields/field.module';
import { FormTypeModule } from './masters/form-type/form-type.module';
import { InvestigationStageModule } from './masters/investigation-stage/investigation-stage.module';
import { InvestigationTypeModule } from './masters/investigation-type/investigation-type.module';
import { IncidentCategorizationModule } from './masters/incident-categorization/incident categorization.module';
import { ActionTypeModule } from './masters/action-type/action-type.module';
import { CountryModule } from './masters/country/country.module';
import { StateModule } from './masters/state/state.module';
import { TimezoneModule } from './masters/timezone/timezone.module';
import { ProductTypeModule } from './masters/product-type/product-type.module';
import { MasterListModule } from './masters/master-list/master-list.module';
import { FormRulesModule } from './form-rules/form-rules.module';
import { ResetPasswordModule } from './auth-reset-password/reset-password.module';
import { RuleEvaluatorModule } from './rule-evaluator/rule-evaluator.module';
import { EmailTemplateModule } from './email-template/email-template.module';
import { OrganizationProfileModule } from './organization-profile/organization-profile.module';
import { ReportModule } from './report/report.module';
import { CaseNoticeModule } from './case-notice/case-notice.module';
import { SystemNotificationModule } from './system-notification/system-notification.module';
import { CronJobsModule } from './cron-jobs/cron-jobs.module';
import { MailModule } from 'src/infra/mail/mail.module';
import { RbacModule } from './rbac/rbac.module';
import { HolidayListModule } from './masters/holiday-list/holiday-list.module';
import { EmailLogModule } from './email-log/email-log.module';
import { FormsAndFieldModule } from './forms-and-fields/forms-and-fields.module';
import { AnalyticsModule } from './analytics/analytics.module';
import { CaseManagementModule } from './case-management/case-management.module';
import { RequestManagementModule } from './request-management/request-management.module';
import { BulkUploadAuditModule } from './bulk-upload-audit/bulk-upload-audit.module';
import { TasksCoreModule } from './tasks-module/tasks-module';
import { RequestManagementWorkspaceModule } from './request-management-workspace/request-management-workspace.module';
import { RequestWorfklowModule } from './request-management-workspace/request-workflow/request-workflow.module';
import { EntityHierarchyCoreModule } from './entity-hierarchy-module/entity-hierarchy-module.module';
import { FormSubmissionCoreModule } from './form-submission-module/form-submission-module.module';
import { CaseManagementWorkspaceModule } from './case-management-workspace/case-management-workspace.module';
import { TrainingModule } from './training-module/training-module.module';
import { TeamsModule } from './teams/teams.module';
@Module({
  imports: [
    ClientSetupModule,
    AuthModule,
    TenantModule,
    RbacModule,
    MailModule,
    CountryModule,
    StateModule,
    TimezoneModule,
    TeamsModule,
    InviteUserModule,
    SetPasswordModule,
    ResetPasswordModule,
    TagModule,
    CaseStatusModule,
    PriorityModule,
    IncidentTypeModule,
    FieldModule,
    FormsAndFieldModule,
    FormTypeModule,
    CaseManagementWorkspaceModule,
    CaseManagementModule,
    FormSubmissionCoreModule,
    InvestigationStageModule,
    InvestigationTypeModule,
    ActionTypeModule,
    IncidentCategorizationModule,
    ProductTypeModule,
    MasterListModule,
    FormRulesModule,
    BulkUploadAuditModule,
    EntityHierarchyCoreModule,
    RuleEvaluatorModule,
    EmailTemplateModule,
    OrganizationProfileModule,
    ReportModule,
    CaseNoticeModule,
    AnalyticsModule,
    MailModule,
    SystemNotificationModule,
    CronJobsModule,
    HolidayListModule,
    EmailLogModule,
    TasksCoreModule,
    RequestManagementWorkspaceModule,
    RequestManagementModule,
    RequestWorfklowModule,
    TrainingModule,
  ],
})
export class ApiModule {}
