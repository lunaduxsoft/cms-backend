import {
  Injectable,
  Logger,
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
  HttpException,
} from '@nestjs/common';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { DataSource, In } from 'typeorm';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { CreateWorkflowGroupDocumentDto } from './dto/create-workflow-group-documents.dto';
import { WorkflowGroupDocumentEntity } from './entities/workflow-group-documents.entity';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { Uuid } from 'src/common/types/common.type';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { applyPaginationAndColumns } from 'src/utils/offset-pagination';
import { plainToInstance } from 'class-transformer';
import { WorkflowGroupDoucmentDto } from './dto/workflow-group-document-list.dto';
import { StatusDto } from 'src/common/dto/toggle-status.dto';

@Injectable()
export class WorkflowGroupDocumentService {
  private readonly logger = new Logger(WorkflowGroupDocumentService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async create(
    tenantConnection: DataSource,
    createData: CreateWorkflowGroupDocumentDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const workflowGroupDocumentRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          WorkflowGroupDocumentEntity,
        );

      await workflowGroupDocumentRepository.insert({
        ...createData,
        workflow_group: { id: createData.workflow_group_id },
        created: { id: user.id },
      });

      return {
        message: 'Workflow Group Document Created Successfully',
      };
    } catch (error) {
      logError(
        'Error Creating New Workflow Group Document',
        this.logger,
        error,
      );
      if (error.code === '23505' && error.detail.includes('name')) {
        throw new ConflictException(
          'Workflow Group Document with this name already exists',
        );
      }
      throw new InternalServerErrorException(
        'Failed to create Workflow Group Document',
      );
    }
  }

  async getAllGroupDocuments(
    queryParam: QueryParamOptionsDto,
    tenantConnection: DataSource,
    workflowGroupId: Uuid,
  ): Promise<OffsetPaginatedDto<WorkflowGroupDoucmentDto>> {
    try {
      const workflowGroupConditionRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          WorkflowGroupDocumentEntity,
        );
      const query = workflowGroupConditionRepository
        .createQueryBuilder('workflowGroupDocument')
        .leftJoinAndSelect('workflowGroupDocument.created', 'created')
        .leftJoinAndSelect('workflowGroupDocument.updated', 'updated')
        .select([
          'workflowGroupDocument',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
        ])
        .where('workflowGroupDocument.workflow_group_id = :id', {
          id: workflowGroupId,
        })
        .orderBy('workflowGroupDocument.created_at', 'DESC');

      const [list, metaDto] =
        await applyPaginationAndColumns<WorkflowGroupDocumentEntity>(
          query,
          queryParam,
          'workflowGroupDocument',
          { skipCount: false, takeAll: false },
        );

      return new OffsetPaginatedDto(
        plainToInstance(WorkflowGroupDoucmentDto, list, {
          excludeExtraneousValues: true,
        }),
        metaDto,
      );
    } catch (error) {
      this.logger.error('Error fetching Workflow Group Documents', error);
      throw new InternalServerErrorException(
        'Failed to retrieve Workflow Group Documents',
      );
    }
  }

  async toggleActiveStatus(
    tenantConnection: DataSource,
    updateIDs: StatusDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const workflowGroupDocumentRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          WorkflowGroupDocumentEntity,
        );

      const result = await workflowGroupDocumentRepository.update(
        { id: In(updateIDs.ids) },
        {
          is_active: () => 'NOT is_active',
          updated: { id: user.id },
        },
      );

      if (result.affected === 0) {
        throw new NotFoundException('No records found for the provided IDs');
      }

      return { message: 'Status updated' };
    } catch (error) {
      this.logger.error(`Error updating status`, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to update status');
    }
  }

  async toggleMandatoryStatus(
    tenantConnection: DataSource,
    updateIDs: StatusDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const workflowGroupDocumentRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          WorkflowGroupDocumentEntity,
        );

      const result = await workflowGroupDocumentRepository.update(
        { id: In(updateIDs.ids) },
        {
          isMandatory: () => 'NOT isMandatory',
          updated: { id: user.id },
        },
      );

      if (result.affected === 0) {
        throw new NotFoundException('No records found for the provided IDs');
      }

      return { message: 'Status updated successfully' };
    } catch (error) {
      this.logger.error(`Error Updating with ID ${updateIDs}`, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to Update Status');
    }
  }

  async deleteGroupDocument(
    tenantConnection: DataSource,
    id: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const workflowGroupDocumentRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          WorkflowGroupDocumentEntity,
        );

      const result = await workflowGroupDocumentRepository.delete({ id });

      if (result.affected === 0) {
        throw new NotFoundException(
          'Document does not exist or already deleted',
        );
      }
      return { message: 'Workflow Group Document deleted successfully' };
    } catch (error) {
      logError(`Error deleting Workflow Group Document`, this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to delete Workflow Group Document',
          );
    }
  }
}
