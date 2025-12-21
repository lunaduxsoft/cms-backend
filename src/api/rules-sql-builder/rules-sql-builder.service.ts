import { RulesInterface } from './interface/rules-sql-builder.interface';
import {
  BadRequestException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { RulesOperator } from 'src/constants/enums/rule-conditions.enums';
import { logError } from 'src/utils/helper-functions/error-logger.util';

export class RulesSqlBuilderService {
  private readonly logger = new Logger(RulesSqlBuilderService.name);

  generateRawSql(rules: RulesInterface[], criteriaPattern: string): string {
    try {
      this.validateCriteriaPattern(criteriaPattern);
      const conditionMap = this.buildConditionMap(rules);

      this.ensureAllPatternIdsExist(criteriaPattern, conditionMap);

      let rawSql = criteriaPattern;
      for (const [id, condition] of conditionMap.entries()) {
        const regex = new RegExp(`\\b${id}\\b`, 'g');
        rawSql = rawSql.replace(regex, condition);
      }
      return rawSql;
    } catch (error) {
      logError('Failed to generate raw SQL', this.logger, error);
      throw new InternalServerErrorException(`Error generating SQL`);
    }
  }

  private validateCriteriaPattern(pattern: string): void {
    const validPatternRegex = /^[\d\s()ANDOR]*$/i;
    const cleanedPattern = pattern.replace(/\bAND\b|\bOR\b/gi, '');
    if (!validPatternRegex.test(cleanedPattern)) {
      throw new BadRequestException(
        'Invalid criteria pattern. Only digits, AND/OR, parentheses are allowed.',
      );
    }
  }

  private ensureAllPatternIdsExist(
    pattern: string,
    conditionMap: Map<number, string>,
  ): void {
    const idsInPattern = [
      ...new Set(pattern.match(/\b\d+\b/g)?.map(Number) ?? []),
    ];
    for (const id of idsInPattern) {
      if (!conditionMap.has(id)) {
        throw new BadRequestException(
          `Trigger ID "${id}" used in pattern but not defined in triggers.`,
        );
      }
    }
  }

  private buildConditionMap(rules: RulesInterface[]): Map<number, string> {
    const conditionMap = new Map<number, string>();
    for (const rule of rules) {
      try {
        const { sequence_id, field, operator, values } = rule;
        const dbField = this.quoteIdentifier(field);
        const condition = this.buildCondition(dbField, operator, values);
        conditionMap.set(sequence_id, `(${condition})`);
      } catch (error) {
        logError(
          `Failed to build condition for Sequence ID ${rule.sequence_id}`,
          this.logger,
          error,
        );

        throw new InternalServerErrorException(
          `Error building condition for Sequence ID ${rule.sequence_id}}`,
        );
      }
    }
    return conditionMap;
  }

  private quoteIdentifier(identifier: string): string {
    return `"${identifier.replace(/"/g, '""')}"`;
  }

  private buildCondition(
    field: string,
    operator: RulesOperator,
    values: string[],
  ): string {
    const handler = this.operatorHandlers[operator];
    if (!handler) {
      throw new BadRequestException(`Unsupported operator "${operator}".`);
    }
    return handler(field, values);
  }

  private readonly operatorHandlers: Record<
    RulesOperator,
    (field: string, values: string[]) => string
  > = {
    [RulesOperator.EQUALS]: (field, value) =>
      `${field} = ${this.singleValue(value)}`,
    [RulesOperator.NOTEQUALS]: (field, value) =>
      `${field} != ${this.singleValue(value)}`,
    [RulesOperator.IS_ANY_OF]: (field, value) =>
      `${field} IN (${value.map(this.escape).join(',')})`,
    [RulesOperator.IS_NOT_ANY_OF]: (field, value) =>
      `${field} NOT IN (${value.map(this.escape).join(',')})`,
    [RulesOperator.GREATER_THAN]: (field, value) =>
      `${field} NOT IN ${this.singleValue(value)}`,
    [RulesOperator.LESS_THAN]: (field, value) =>
      `${field} < ${this.singleValue(value)}`,
    [RulesOperator.GREATER_THAN_OR_EQUAL]: (field, value) =>
      `${field} => ${this.singleValue(value)}`,
    [RulesOperator.LESS_THAN_OR_EQUAL]: (field, value) =>
      `${field} <= ${this.singleValue(value)}`,
    [RulesOperator.BETWEEN]: (field, values) => {
      if (values.length !== 2) {
        throw new BadRequestException(
          `"Between" operator requires exactly two values.`,
        );
      }
      return `${field} BETWEEN ${this.escape(values[0])} AND ${this.escape(values[1])}`;
    },
  };

  private singleValue(values: string[]): string {
    if (values.length !== 1) {
      throw new BadRequestException(
        'This operator requires exactly one value.',
      );
    }
    return this.escape(values[0]);
  }

  private escape(value: string): string {
    return `'${value.replace(/'/g, "''")}'`;
  }

  private escapeLikePattern(value: string): string {
    return `'%${value.replace(/[%_]/g, '\\$&').replace(/'/g, "''")}%' ESCAPE '\\'`;
  }
}
