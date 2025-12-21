import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { Brackets, DataSource, Repository, SelectQueryBuilder } from 'typeorm';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { Uuid } from 'src/common/types/common.type';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { plainToInstance } from 'class-transformer';
import { RuleEvaluatorService } from 'src/api/rule-evaluator/services/rule-evaluator.service';
import { FormInputInterface } from 'src/common/interface/form-input.interface';
import { FormsFetchOutput } from '../dto/forms-output.dto';
import { FormRulesEntity } from '../entities/form-rules.entity';
import {
  RuleEvaluationMode,
  TriggerFilterType,
} from 'src/constants/enums/rule-conditions.enums';

type FormRuleFetchResult = {
  firstForm: FormRulesEntity;
  remainingForms: FormRulesEntity[];
};
@Injectable()
export class FormRuleTriggerService {
  private readonly logger = new Logger(FormRuleTriggerService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    private readonly ruleEvaluatorService: RuleEvaluatorService,
  ) {}

  async triggerFormRule(
    tenantConnection: DataSource,
    formInput: FormInputInterface,
    isQuickAdd: boolean,
  ): Promise<CommonResponseDto> {
    try {
      const formRulesRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        FormRulesEntity,
      );

      const formRules = await formRulesRepository
        .createQueryBuilder('formRule')
        .leftJoinAndSelect('formRule.form_rule_condition', 'formRuleCondition')
        .select([
          'formRule.id',
          'formRule.name',
          'formRule.sequence_order',
          'formRule.criteria_pattern',
          'formRule.trigger_filter',
          'formRule.is_active',
          'formRuleCondition',
          'formRuleCondition.form_rule_id',
          'formRuleCondition.sequence_order',
        ])
        .where('formRule.is_active = :status', { status: true })
        .orderBy('formRule.sequence_order', 'ASC')
        .addOrderBy('formRuleCondition.sequence_order', 'ASC')
        .getMany();

      if (!formRules.length) {
        throw new BadRequestException(
          'No Form Rules are configured. Please contact your admin',
        );
      }
      const matchedRule = await this.filterMatchingRules(formRules, formInput);

      if (matchedRule) {
        const forms = await this.fetchFormsForRule(
          formRulesRepository,
          matchedRule.id,
          isQuickAdd,
        );

        return {
          message: `Form Rule Triggered for given inputs : ${matchedRule.name}`,
          data: plainToInstance(FormsFetchOutput, forms, {
            excludeExtraneousValues: true,
          }),
        };
      } else {
        return {
          message: 'No Form Rules matched the given input',
        };
      }
    } catch (error) {
      logError('Error Triggering Form Rule', this.logger, error);

      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to Trigger Form Rule');
    }
  }

  private async filterMatchingRules(
    formRules: FormRulesEntity[],
    formInput: FormInputInterface,
  ): Promise<FormRulesEntity | null> {
    const sortedRules = [...formRules].sort(
      (a, b) => (a.sequence_order ?? 0) - (b.sequence_order ?? 0),
    );

    const firstRule = sortedRules[0];

    if (firstRule.trigger_filter === TriggerFilterType.ALL_CASES) {
      return firstRule;
    }

    const filterCriteriaRules = sortedRules.filter(
      (rule) =>
        rule.trigger_filter === TriggerFilterType.FILTER_CRITERIA &&
        rule.form_rule_condition?.length > 0,
    );

    const conditionAccessKey = 'form_rule_condition';

    const matchedConditionalRule =
      await this.ruleEvaluatorService.evaluateRules(
        filterCriteriaRules,
        formInput,
        conditionAccessKey,
        RuleEvaluationMode.FIRST_MATCH,
      );

    const matchedConditionalRules = matchedConditionalRule
      ? [matchedConditionalRule]
      : [];

    const allCasesFormRules = sortedRules.filter(
      (rule) => rule.trigger_filter === TriggerFilterType.ALL_CASES,
    );
    const possibleMatches = [...allCasesFormRules, ...matchedConditionalRules];

    possibleMatches.sort(
      (a, b) => (a.sequence_order ?? 0) - (b.sequence_order ?? 0),
    );

    return possibleMatches[0] ?? null;
  }

  private async fetchFormsForRule(
    formRulesRepository: Repository<FormRulesEntity>,
    formRuleId: Uuid,
    isQuickAdd: boolean,
  ): Promise<FormRuleFetchResult> {
    try {
      const [firstFormResult, remainingFormsResult] = await Promise.all([
        this.buildFirstFormQuery(
          formRulesRepository,
          formRuleId,
          isQuickAdd,
        ).getOne(),
        this.buildRemainingFormsQuery(
          formRulesRepository,
          formRuleId,
        ).getMany(),
      ]);

      return {
        firstForm: firstFormResult,
        remainingForms: remainingFormsResult,
      };
    } catch (error) {
      logError(
        `Error fetching forms for rule ID: ${formRuleId}`,
        this.logger,
        error,
      );
      throw new InternalServerErrorException('Failed to fetch forms');
    }
  }

  private buildFirstFormQuery(
    formRulesRepository: Repository<FormRulesEntity>,
    formRuleId: Uuid,
    isQuickAdd: boolean,
  ): SelectQueryBuilder<FormRulesEntity> {
    const query = formRulesRepository
      .createQueryBuilder('formRule')
      .leftJoinAndSelect('formRule.form_type_mapping', 'formTypeMapping')
      .leftJoinAndSelect('formTypeMapping.form_type', 'formType')
      .leftJoinAndSelect('formTypeMapping.form_mapping', 'formMapping')
      .leftJoinAndSelect('formMapping.form', 'form')
      .leftJoinAndSelect('form.pages', 'pages')
      .leftJoinAndSelect('pages.formFields', 'formFields')
      .leftJoinAndSelect(
        'formFields.form_field_dependency',
        'form_field_dependency',
      )
      .leftJoinAndSelect(
        'formFields.form_field_copy_down_to',
        'form_field_copy_down_to',
      )
      .leftJoinAndSelect('formFields.field', 'field')
      .leftJoinAndSelect(
        'field.options',
        'options',
        'options.is_active = :isActive',
        { isActive: true },
      )
      .select([
        'formRule.id',
        'formRule.name',
        'formTypeMapping.sequence_order',
        'formMapping.sequence_order',
        'formType.id',
        'formType.name',
        'form.id',
        'form.name',
        'form.description',
        'pages.id',
        'pages.sequence_order',
        'pages.name',
        'pages.description',
        'formFields.id',
        'formFields.sequence_order',
        'formFields.name',
        'formFields.default_value',
        'formFields.tooltip',
        'formFields.isQuickAddEnabled',
        'formFields.validation_rules',
        'formFields.subform_configuration',
        'field.id',
        'field.type',
        'options.id',
        'options.name',
        'form_field_dependency.id',
        'form_field_dependency.control_field_id',
        'form_field_dependency.dependent_field_id',
        'form_field_dependency.trigger_operator',
        'form_field_dependency.trigger_value',
        'form_field_dependency.set_value',
        'form_field_dependency.is_mandatory',
        'form_field_dependency.is_active',
        'form_field_copy_down_to.id',
        'form_field_copy_down_to.copy_from_field_id',
        'form_field_copy_down_to.copy_to_field_id',
        'form_field_copy_down_to.rules',
        'form_field_copy_down_to.value',
        'form_field_copy_down_to.stop_type',
        'form_field_copy_down_to.is_active',
      ])
      .where('formRule.id = :id', { id: formRuleId })
      .andWhere('formTypeMapping.sequence_order = :formTypeSeq', {
        formTypeSeq: 1,
      })
      .andWhere('formMapping.sequence_order = :formSeq', { formSeq: 1 })
      .orderBy('formTypeMapping.sequence_order', 'ASC')
      .addOrderBy('formMapping.sequence_order', 'ASC')
      .addOrderBy('formFields.sequence_order', 'ASC');

    if (isQuickAdd) {
      query.andWhere('formFields.isQuickAddEnabled = true');
    }

    return query;
  }

  private buildRemainingFormsQuery(
    formRulesRepository: Repository<FormRulesEntity>,
    formRuleId: Uuid,
  ): SelectQueryBuilder<FormRulesEntity> {
    return formRulesRepository
      .createQueryBuilder('formRule')
      .leftJoinAndSelect('formRule.form_type_mapping', 'formTypeMapping')
      .leftJoinAndSelect('formTypeMapping.form_type', 'formType')
      .leftJoinAndSelect('formTypeMapping.form_mapping', 'formMapping')
      .leftJoinAndSelect('formMapping.form', 'form')
      .select([
        'formRule.id',
        'formRule.name',
        'formTypeMapping.sequence_order',
        'formMapping.sequence_order',
        'formType.id',
        'formType.name',
        'form.id',
        'form.name',
      ])
      .where('formRule.id = :id', { id: formRuleId })
      .andWhere(
        new Brackets((qb) => {
          qb.where('formTypeMapping.sequence_order != :formTypeSeq', {
            formTypeSeq: 1,
          }).orWhere('formMapping.sequence_order != :formSeq', { formSeq: 1 });
        }),
      )
      .orderBy('formTypeMapping.sequence_order', 'ASC')
      .addOrderBy('formMapping.sequence_order', 'ASC');
  }
}
