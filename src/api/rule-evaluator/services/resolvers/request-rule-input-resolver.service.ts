import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { RequestEntity } from 'src/api/request-management/request/entities/request.entity';
import { FormInputInterface } from 'src/common/interface/form-input.interface';
import { RuleType } from 'src/constants/enums/rule-conditions.enums';
import { logError } from 'src/utils/helper-functions/error-logger.util';

@Injectable()
export class RequestRuleInputResolverService {
  private readonly logger = new Logger(RequestRuleInputResolverService.name);

  async resolveRequestInput(
    rules: any[] | any,
    requestData: RequestEntity,
  ): Promise<FormInputInterface> {
    try {
      const result: FormInputInterface = {};
      const normalizedRules = Array.isArray(rules) ? rules : [rules];

      for (const rule of normalizedRules) {
        const key = rule.column_id || rule.column_name;

        switch (rule.rule_type) {
          case RuleType.STATIC:
            result[key] = requestData?.[rule.column_name];
            break;

          case RuleType.FORMFIELD: {
            const formField = requestData?.form_submission
              ?.flatMap((fs) => fs.form_field_submission ?? [])
              .find((ffs) => ffs.form_field_id === rule.column_id);
            result[key] = formField?.rawValue;
            break;
          }

          default:
            result[key] = null;
        }
      }
      return result;
    } catch (error) {
      logError('Error processing request input', this.logger, error);
      throw new InternalServerErrorException('Failed to process request input');
    }
  }
}
