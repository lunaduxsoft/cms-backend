import { Injectable } from '@nestjs/common';
import { CaseEntity } from 'src/api/case-management/case/entities/case.entity';
import { CaseWorkflowPlaceholder } from 'src/constants/enums/case-management/case-workflow.enums';
import { getConfig } from 'src/infra/config/app.config';

@Injectable()
export class CasePlaceholderResolver {
  constructor() {}

  resolvePlaceholders(template: string, caseData: CaseEntity): string {
    const mapping: Record<CaseWorkflowPlaceholder, string> = {
      [CaseWorkflowPlaceholder.CASE_ID]: caseData.case_id ?? '',
      [CaseWorkflowPlaceholder.PRODUCT_TYPE]: caseData.product_type?.name ?? '',
      [CaseWorkflowPlaceholder.ASSIGNED_GROUP]:
        caseData.case_assignment
          ?.map((a) => a.assigned_group?.name)
          .filter(Boolean) // remove null/undefined
          .join(', ') ?? '',

      [CaseWorkflowPlaceholder.ASSIGNED_USER]:
        caseData.case_assignment
          ?.map((a) => this.formatUser(a.assigned_user))
          .filter(Boolean)
          .join(', ') ?? '',

      [CaseWorkflowPlaceholder.CASE_ENTITY_DETAILS]: this.formatEntityHierarchy(
        caseData.entity_hierarchy_mapping,
      ),
      [CaseWorkflowPlaceholder.CREATED_DATE]: caseData.created_at
        ? caseData.created_at.toISOString()
        : '',
      [CaseWorkflowPlaceholder.CREATED_BY]: this.formatUser(caseData.created),
      [CaseWorkflowPlaceholder.FRAUD_NATURE]:
        caseData.incident_categorization?.name ?? '',
      [CaseWorkflowPlaceholder.CASE_STATUS]: caseData.case_status?.name ?? '',
      [CaseWorkflowPlaceholder.CASE_URL]: this.buildCaseUrl(caseData.case_id),
    };

    let resolved = template;
    for (const [key, value] of Object.entries(mapping)) {
      resolved = resolved.replace(new RegExp(`{{${key}}}`, 'g'), value ?? '');
    }

    return resolved;
  }

  private formatUser(user?: {
    first_name?: string;
    middle_name?: string;
    last_name?: string;
  }): string {
    if (!user) return '';
    return [user.first_name, user.middle_name, user.last_name]
      .filter(Boolean)
      .join(' ')
      .trim();
  }

  private formatEntityHierarchy(entities?: any[]): string {
    if (!entities?.length) return '';
    return entities
      .map((e) => `${e.level_hierarchy?.name}: ${e.entity?.name}`)
      .join(', ');
  }

  private buildCaseUrl(caseId: string): string {
    const baseDomain = getConfig().domain;
    // const caseUrl = `https://${tenantSchema}.${baseDomain}/case-management/view/${caseId}?sideTab=Case+Details&mainTab=Incident+Report`;

    return `https://yourdomain.com/cases/${caseId}`;
  }
}
