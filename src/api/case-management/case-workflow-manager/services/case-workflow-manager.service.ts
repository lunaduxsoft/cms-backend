import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { CreateCaseDto } from 'src/api/case-management/case/dto/create-case.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { transformCaseInput } from 'src/utils/helper-functions/transform-case-data.util';
import { EntityManager } from 'typeorm';
import { CaseWorkflowGroupConditionEntity } from '../entities/case-workflow-group-condition.entity';
import { CaseWorkflowGroupDocumentEntity } from '../entities/case-workflow-group-document.entity';
import { CaseWorkflowGroupLevelEntity } from '../entities/case-workflow-group-level.entity';
import { CaseWorkflowUserLevelEntity } from '../entities/case-workflow-user-level.entity';
import { CaseWorkflowUserTatEntity } from '../entities/case-workflow-user-tat.entity';
import { CaseWorkflowEntity } from '../entities/case-workflow.entity';
import { Uuid } from 'src/common/types/common.type';
import { RuleEvaluatorService } from 'src/api/rule-evaluator/services/rule-evaluator.service';
import { WorkflowLoaderService } from './workflow-loader.service';
import { UserLevelRole } from 'src/constants/enums/case-management/fraud-workflow.enums';
import { WorkflowEntity } from 'src/api/case-management-workspace/fraud-workflow/workflow/entities/workflow.entity';
import { CaseWorkflowUserUpdateCaseConfigEntity } from '../entities/case-workflow-user-case-update-config.entity';

@Injectable()
export class CaseWorkflowManagerService {
  private readonly logger = new Logger(CaseWorkflowManagerService.name);

  constructor(
    private readonly ruleEvaluatorService: RuleEvaluatorService,
    private readonly workflowLoaderService: WorkflowLoaderService,
  ) {}

  async resolveWorkflowMatching(
    queryRunnerManager: EntityManager,
    caseInput: CreateCaseDto,
  ) {
    const transformedCaseInput = transformCaseInput(caseInput);

    const workflowRepository = queryRunnerManager.getRepository(WorkflowEntity);

    const workflows = await workflowRepository
      .createQueryBuilder('workflow')
      .leftJoinAndSelect('workflow.workflow_rules', 'workflowRules')
      .select([
        'workflow.id',
        'workflow.sequence_order',
        'workflow.trigger_event',
        'workflowRules.sequence_order',
        'workflowRules.logical_operator',
        'workflowRules.column_name',
        'workflowRules.column_id',
        'workflowRules.operator',
        'workflowRules.values',
      ])
      .where('workflow.is_active = :status', { status: true })
      .orderBy('workflow.sequence_order', 'ASC')
      .getMany();

    const conditionAccessKey = 'workflow_rules';
    return await this.ruleEvaluatorService.evaluateRules(
      workflows,
      transformedCaseInput,
      conditionAccessKey,
    );
  }

  async createWorkflowSnapshot(
    queryRunnerManager: EntityManager,
    caseId: Uuid,
    workflowId: Uuid,
    caseCreatorId: Uuid,
  ) {
    try {
      const workflow: WorkflowEntity =
        await this.workflowLoaderService.loadWorkflow(
          queryRunnerManager,
          workflowId,
        );

      const caseWorkflowRepository =
        queryRunnerManager.getRepository(CaseWorkflowEntity);
      const groupLevelRepo = queryRunnerManager.getRepository(
        CaseWorkflowGroupLevelEntity,
      );
      const caseUserLevelRepository = queryRunnerManager.getRepository(
        CaseWorkflowUserLevelEntity,
      );
      const caseUserTatRepository = queryRunnerManager.getRepository(
        CaseWorkflowUserTatEntity,
      );
      const caseGroupConditionRepository = queryRunnerManager.getRepository(
        CaseWorkflowGroupConditionEntity,
      );
      const caseGroupDocumentRepository = queryRunnerManager.getRepository(
        CaseWorkflowGroupDocumentEntity,
      );
      const caseUserUpdateCaseRepository = queryRunnerManager.getRepository(
        CaseWorkflowUserUpdateCaseConfigEntity,
      );
      const { workflow_group_level, ...coreWorkflow } = workflow;

      const {
        identifiers: [{ id: caseWorkflowId }],
      } = await caseWorkflowRepository.insert({
        case_id: caseId,
        workflow_id: coreWorkflow.id,
        name: coreWorkflow.name,
        description: coreWorkflow.description,
        trigger_event: coreWorkflow.trigger_event,
      });

      // Prepare group levels

      const insertedCaseGroupLevels = workflow_group_level.map(
        (groupLevel) => ({
          case_id: caseId,
          case_workflow_id: caseWorkflowId,
          group_id: groupLevel.group.id,
          sequence_order: groupLevel.sequence_order,
          criteria_pattern: groupLevel.criteria_pattern,
          execute_group_action: groupLevel.execute_group_action,
          workflow_group_level_id: groupLevel.id,
          config: groupLevel.config,
        }),
      );

      const { identifiers: insertedGroupIds } = await groupLevelRepo.insert(
        insertedCaseGroupLevels,
      );
      const userLevels: Partial<CaseWorkflowUserLevelEntity>[] = [];
      const groupConditions: Partial<CaseWorkflowGroupConditionEntity>[] = [];
      const groupDocuments: Partial<CaseWorkflowGroupDocumentEntity>[] = [];

      workflow_group_level.forEach((group, index) => {
        const insertedGroupId = insertedGroupIds[index].id;

        group.workflow_user_level.forEach((userLevel) => {
          const assignedUserId =
            userLevel.user_id ??
            (userLevel.assigned_role === UserLevelRole.CASE_CREATOR
              ? caseCreatorId
              : null);

          userLevels.push({
            case_id: caseId,
            case_group_level_id: insertedGroupId,
            sequence_order: userLevel.sequence_order,
            assigned_actor: userLevel.assigned_actor,
            assigned_role: userLevel.assigned_role ?? null,
            assigned_user_id: assignedUserId,
            set_cta_config: userLevel.set_cta_config,
            workflow_user_level_id: userLevel.id,
          });
        });

        group.workflow_group_condition.forEach((condition) => {
          groupConditions.push({
            case_group_level_id: insertedGroupId,
            sequence_order: condition.sequence_order,
            logical_operator: condition.logical_operator,
            column_name: condition.column_name,
            column_id: condition.column_id,
            operator: condition.operator,
            values: condition.values,
            workflow_group_condition_id: condition.id,
          });
        });

        group.workflow_group_document.forEach((doc) => {
          groupDocuments.push({
            case_id: caseId,
            case_group_level_id: insertedGroupId,
            name: doc.name,
            description: doc.description,
            isMandatory: doc.isMandatory,
            workflow_group_document_id: doc.id,
          });
        });
      });

      const { identifiers: insertedCaseUserLevels } =
        await caseUserLevelRepository.insert(userLevels);
      await caseGroupConditionRepository.insert(groupConditions);
      await caseGroupDocumentRepository.insert(groupDocuments);

      const userLevelIdToInsertedId = new Map<string, string>();
      insertedCaseUserLevels.forEach((inserted, idx) => {
        userLevelIdToInsertedId.set(
          userLevels[idx].workflow_user_level_id,
          inserted.id,
        );
      });

      const userTats: Partial<CaseWorkflowUserTatEntity>[] = [];
      const userCaseUpdateConfig: Partial<CaseWorkflowUserUpdateCaseConfigEntity>[] =
        [];

      workflow_group_level.forEach((group) => {
        group.workflow_user_level.forEach((userLevel) => {
          const insertedUserLevelId = userLevelIdToInsertedId.get(userLevel.id);
          if (!insertedUserLevelId) {
            this.logger.error(
              `Missing insertedUserLevelId for workflow_user_level_id: ${userLevel.id}`,
            );
            throw new InternalServerErrorException(
              'Failed to map UserTat to UserLevel snapshot',
            );
          }

          userLevel.workflow_user_level_tat.forEach((userTat) => {
            userTats.push({
              case_user_level_id: insertedUserLevelId as Uuid,
              tat_days: userTat.tat_days,
            });
          });

          userLevel.workflow_user_update_case_config.forEach(
            (userUpdateConfig) => {
              userCaseUpdateConfig.push({
                case_user_level_id: insertedUserLevelId as Uuid,
                case_status_id: userUpdateConfig.case_status_id ?? null,
                case_sub_status_id: userUpdateConfig.case_sub_status_id ?? null,
              });
            },
          );
        });
      });

      await caseUserTatRepository.insert(userTats);
      await caseUserUpdateCaseRepository.insert(userCaseUpdateConfig);
    } catch (error) {
      logError('Error snapshotting Workflow', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to snapshot Workflow');
    }
  }
}
