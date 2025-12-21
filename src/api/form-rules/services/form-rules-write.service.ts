import {
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { DataSource } from 'typeorm';
import { CreateFormRulesDto } from '../dto/create-form-rules.dto';
import { FormRulesConditionEntity } from '../entities/form-rules-condition.entity';
import { FormRulesFormMapEntity } from '../entities/form-rules-form-map.entity';
import { FormRulesFormTypeMapEntity } from '../entities/form-rules-form-type-map.entity';
import { FormRulesEntity } from '../entities/form-rules.entity';
import { CommonReorderDto } from 'src/common/dto/common-reorder.dto';
import { UpdateFormRulesDto } from '../dto/update-form-rules.dto';
import { Uuid } from 'src/common/types/common.type';

@Injectable()
export class FormRulesWriteService {
  private readonly logger = new Logger(FormRulesWriteService.name);

  async createFormRules(
    tenantConnection: DataSource,
    createFormRules: CreateFormRulesDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const formRulesRepository =
        queryRunner.manager.getRepository(FormRulesEntity);
      const formRuleConditionRepository = queryRunner.manager.getRepository(
        FormRulesConditionEntity,
      );
      const formTypeMapRepository = queryRunner.manager.getRepository(
        FormRulesFormTypeMapEntity,
      );
      const formMapRepository = queryRunner.manager.getRepository(
        FormRulesFormMapEntity,
      );

      const { rules, form_type_mapping, ...restFormRuleData } = createFormRules;

      const formRuleResult = await formRulesRepository.insert({
        ...restFormRuleData,
        created: { id: user.id },
      });

      const ruleConditionEntities = rules.map((rule) => ({
        ...rule,
        form_rule: { id: formRuleResult.identifiers[0].id },
        column_name: rule.column_name ?? null,
        column_id: rule.column_id ?? null,
        created: { id: user.id },
      }));
      await formRuleConditionRepository.insert(ruleConditionEntities);

      const formTypePromises = form_type_mapping.map(async (formType) => {
        const formTypeResult = await formTypeMapRepository.insert({
          form_rule: { id: formRuleResult.identifiers[0].id },
          form_type: { id: formType.form_type_id },
          sequence_order: formType.sequence_order,
        });

        const formMappings = formType.form_mapping.map((formMap) => ({
          form_type_mapping: { id: formTypeResult.identifiers[0].id },
          form: { id: formMap.form_id },
          sequence_order: formMap.sequence_order,
        }));

        if (formMappings.length) {
          await formMapRepository.insert(formMappings);
        }
      });

      await Promise.all(formTypePromises);

      await queryRunner.commitTransaction();

      return {
        message: 'Form Rules created Successfully',
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError('Error creating Form Rules', this.logger, error);
      if (error.code === '23505') {
        throw new ConflictException(
          'Form Rule with this name or sequence already exists',
        );
      }
      throw new InternalServerErrorException('Failed to create Form Rules');
    } finally {
      await queryRunner.release();
    }
  }

  async updateFormRules(
    tenantConnection: DataSource,
    formRuleId: Uuid,
    updateFormRules: UpdateFormRulesDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const formRulesRepository =
        queryRunner.manager.getRepository(FormRulesEntity);
      const formRuleConditionRepository = queryRunner.manager.getRepository(
        FormRulesConditionEntity,
      );
      const formTypeMapRepository = queryRunner.manager.getRepository(
        FormRulesFormTypeMapEntity,
      );
      const formMapRepository = queryRunner.manager.getRepository(
        FormRulesFormMapEntity,
      );

      const {
        isRuleUpdated,
        rules,
        isFormMappingUpdated,
        form_type_mapping,
        ...restFormData
      } = updateFormRules;

      await formRulesRepository.update(formRuleId, {
        ...restFormData,
        updated: { id: user.id },
      });

      if (updateFormRules.trigger_filter || (rules && rules.length > 0)) {
        const existingConditions = await formRuleConditionRepository.find({
          where: { form_rule: { id: formRuleId } },
        });

        if (existingConditions.length > 0) {
          const result = await formRuleConditionRepository.delete({
            form_rule: { id: formRuleId },
          });

          if (result.affected === 0) {
            throw new NotFoundException(
              'Form Rule do not exist or already deleted',
            );
          }
        }

        if (rules && rules.length > 0) {
          const ruleConditionEntities = rules.map((rule) => ({
            ...rule,
            form_rule: { id: formRuleId },
            column_name: rule.column_name ?? null,
            column_id: rule.column_id ?? null,
            updated: { id: user.id },
          }));

          await formRuleConditionRepository.insert(ruleConditionEntities);
        }
      }

      if (isFormMappingUpdated && isFormMappingUpdated !== undefined) {
        const result = await formTypeMapRepository.delete({
          form_rule: { id: formRuleId },
        });

        if (result.affected === 0) {
          throw new NotFoundException(
            'Form Type Mappings do not exist or already deleted',
          );
        }

        if (form_type_mapping && form_type_mapping.length > 0) {
          const formTypePromises = form_type_mapping.map(async (formType) => {
            const formTypeResult = await formTypeMapRepository.insert({
              form_rule: { id: formRuleId },
              form_type: { id: formType.form_type_id },
              sequence_order: formType.sequence_order,
            });

            const formMappings = formType.form_mapping.map((formMap) => ({
              form_type_mapping: { id: formTypeResult.identifiers[0].id },
              form: { id: formMap.form_id },
              sequence_order: formMap.sequence_order,
            }));

            if (formMappings.length) {
              await formMapRepository.insert(formMappings);
            }
          });

          await Promise.all(formTypePromises);
        }
      }

      await queryRunner.commitTransaction();

      return {
        message: 'Form Rules updated Successfully',
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError('Error updating Form Rules', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to update Form Rules');
    } finally {
      await queryRunner.release();
    }
  }

  async reorderFormRules(
    tenantConnection: DataSource,
    reorderedFormRule: CommonReorderDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const currentRecord = await queryRunner.manager
        .getRepository(FormRulesEntity)
        .createQueryBuilder('formRule')
        .where('formRule.id = :id', { id: reorderedFormRule.id })
        .select([
          'formRule.id as id',
          'formRule.sequence_order as sequence_order',
        ])
        .getRawOne();

      if (!currentRecord)
        throw new NotFoundException(
          `Form Rule with ID ${reorderedFormRule.id} does not exists`,
        );

      const currentOrder = currentRecord.sequence_order;

      //Update sequence_order
      if (reorderedFormRule.sequence_order > currentOrder) {
        // Moving down: Decrement sequence_order
        await queryRunner.manager
          .createQueryBuilder()
          .update(FormRulesEntity)
          .set({ sequence_order: () => `"sequence_order" - 1` })
          .where(
            'sequence_order > :currentOrder AND sequence_order <= :newOrder',
            {
              currentOrder,
              newOrder: reorderedFormRule.sequence_order,
            },
          )
          .execute();
      } else if (reorderedFormRule.sequence_order < currentOrder) {
        // Moving up: Increment sequence_order for fields that are moved up
        await queryRunner.manager
          .createQueryBuilder()
          .update(FormRulesEntity)
          .set({ sequence_order: () => `"sequence_order" + 1` })
          .where(
            'sequence_order >= :newOrder AND sequence_order < :currentOrder',
            {
              currentOrder,
              newOrder: reorderedFormRule.sequence_order,
            },
          )
          .execute();
      }

      //Set the new sequence_order
      await queryRunner.manager
        .createQueryBuilder()
        .update(FormRulesEntity)
        .set({
          sequence_order: reorderedFormRule.sequence_order,
          updated: { id: user.id },
        })
        .where('id = :id', { id: reorderedFormRule.id })
        .execute();

      await queryRunner.commitTransaction();
      return {
        message: 'Re Ordered Form Rule successfully',
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError(`Error re ordering Form Rule`, this.logger, error);
      throw new InternalServerErrorException(
        `Failed to re order Form Rule :  ${error.message}`,
      );
    } finally {
      await queryRunner.release();
    }
  }
}
