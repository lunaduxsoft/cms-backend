import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { CaseEntity } from 'src/api/case-management/case/entities/case.entity';
import { FormInputInterface } from 'src/common/interface/form-input.interface';
import { RuleType } from 'src/constants/enums/rule-conditions.enums';
import { logError } from 'src/utils/helper-functions/error-logger.util';

@Injectable()
export class CaseRuleInputResolverService {
  private readonly logger = new Logger(CaseRuleInputResolverService.name);

  async resolveCaseInput(
    rules: any[] | any,
    caseData: CaseEntity,
  ): Promise<FormInputInterface> {
    try {
      const result: FormInputInterface = {};
      const normalizedRules = Array.isArray(rules) ? rules : [rules];

      for (const rule of normalizedRules) {
        const key = rule.column_id || rule.column_name;

        switch (rule.rule_type) {
          case RuleType.STATIC:
            result[key] = caseData?.[rule.column_name];
            break;

          case RuleType.FORMFIELD: {
            const formField = caseData?.form_submission
              ?.flatMap((fs) => fs.form_field_submission ?? [])
              .find((ffs) => ffs.form_field_id === rule.column_id);
            result[key] = formField?.rawValue;
            break;
          }

          case RuleType.ENTITY_MAPPING: {
            const mapping = caseData?.entity_hierarchy_mapping?.find(
              (m) => m.level_hierarchy_id === Number(rule.column_id),
            );
            result[key] = mapping?.entity_id;
            break;
          }

          default:
            result[key] = null;
        }
      }
      return result;
    } catch (error) {
      logError('Error processing case input', this.logger, error);
      throw new InternalServerErrorException('Failed to process case input');
    }
  }
}
