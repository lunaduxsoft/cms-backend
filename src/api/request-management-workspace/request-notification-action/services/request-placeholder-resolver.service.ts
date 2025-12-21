import { Injectable } from '@nestjs/common';
import { RequestEntity } from 'src/api/request-management/request/entities/request.entity';
import { RequestWorkflowPlaceholder } from 'src/constants/enums/request-management/request-workflow.enums';
import { getConfig } from 'src/infra/config/app.config';

@Injectable()
export class RequestPlaceholderResolver {
  constructor() {}

  resolveRequestPlaceholders(
    template: string,
    requestData: RequestEntity,
    tenantSchema: string,
  ): string {
    const mapping: Record<RequestWorkflowPlaceholder, string> = {
      [RequestWorkflowPlaceholder.REQUEST_ID]: requestData.request_id ?? '',
      [RequestWorkflowPlaceholder.FORM_TYPE]: requestData.form_type?.name ?? '',
      [RequestWorkflowPlaceholder.ASSIGNED_USER]:
        requestData.request_assignment
          ?.map((a) => this.formatUser(a.assigned_user))
          .filter(Boolean)
          .join(', ') ?? '',

      [RequestWorkflowPlaceholder.CREATED_DATE]: requestData.created_at
        ? requestData.created_at.toISOString()
        : '',
      [RequestWorkflowPlaceholder.CREATED_BY]: this.formatUser(
        requestData.created,
      ),
      [RequestWorkflowPlaceholder.REQUEST_URL]: this.buildCaseUrl(
        requestData.request_id,
        tenantSchema,
      ),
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

  private buildCaseUrl(requestId: string, tenantSchema: string): string {
    const baseDomain = getConfig().domain;
    const requestUrl = `https://${tenantSchema}.${baseDomain}/request-management/view/${requestId}`;

    return requestUrl;
  }
}
