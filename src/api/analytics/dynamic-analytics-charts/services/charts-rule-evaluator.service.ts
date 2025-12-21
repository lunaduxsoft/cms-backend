import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import {
  RulesLogicalOperator,
  RulesOperator,
  RuleType,
} from 'src/constants/enums/rule-conditions.enums';
import { Brackets } from 'typeorm';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { ChartsComponentRulesEntity } from '../entities/charts-component-rules.entity';

@Injectable()
export class ChartsRuleEvaluatorService {
  private readonly logger = new Logger(ChartsRuleEvaluatorService.name);

  evaluateRules(rules: ChartsComponentRulesEntity[]): {
    expression: Brackets;
    parameters: Record<string, any>;
  } {
    // console.log('rules :', rules);
    try {
      const parameters: Record<string, any> = {};
      const expression = new Brackets((qb) => {
        rules.forEach((rule, index) => {
          if (!rule.operator) {
            this.logger.warn(`Skipping rule ${index}: missing operator`);
            return;
          }
          if (!rule.values || rule.values.length === 0) {
            this.logger.warn(`Skipping rule ${index}: no values provided`);
            return;
          }

          const paramKey = `rule_${index}`;
          const values = rule.values;
          const operatorSql = this.getOperatorSql(
            rule.operator as RulesOperator,
            values.length,
            paramKey,
          );

          let fieldFilter = '';
          let columnPath = ''; // The column to filter on

          if (rule.rule_type === RuleType.FORMFIELD) {
            fieldFilter = `ffs.form_field_id = :formFieldId_${index}`;
            columnPath = `ffs."rawValue"`;
            parameters[`formFieldId_${index}`] = rule.form_field_id;
          } else if (rule.rule_type === RuleType.ENTITY_MAPPING) {
            fieldFilter = `cehm.level_hierarchy_id = :level_${index}`;
            columnPath = `cehm.entity_id`;
            parameters[`level_${index}`] = Number(rule.column_id);
          } else if (rule.rule_type === RuleType.STATIC) {
            columnPath = `case.${rule.column_name}`;
            fieldFilter = '';
          }

          const whereClause = fieldFilter
            ? `(${fieldFilter} AND ${columnPath} ${operatorSql})`
            : `${columnPath} ${operatorSql}`;

          if (rule.logical_operator === RulesLogicalOperator.OR) {
            qb.orWhere(whereClause, { [paramKey]: values });
          } else {
            qb.andWhere(whereClause, { [paramKey]: values });
          }

          parameters[paramKey] = values.length === 1 ? values[0] : values;
        });
      });

      return { expression, parameters };
    } catch (error) {
      logError(
        'Error evaluating rules for Charts Analytics',
        this.logger,
        error,
      );
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to evalue rules for Charts Analytics',
          );
    }
  }

  private getOperatorSql(
    operator: RulesOperator,
    valueCount: number,
    paramKey: string,
  ): string {
    switch (operator) {
      case RulesOperator.EQUALS:
        return valueCount > 1 ? `IN (:...${paramKey})` : `= :${paramKey}`;
      case RulesOperator.NOTEQUALS:
        return valueCount > 1 ? `NOT IN (:...${paramKey})` : `!= :${paramKey}`;
      case RulesOperator.IS_ANY_OF:
        return `IN (:...${paramKey})`;
      case RulesOperator.IS_NOT_ANY_OF:
        return `NOT IN (:...${paramKey})`;
      default:
        throw new BadRequestException(`Unsupported operator: ${operator}`);
    }
  }
}
