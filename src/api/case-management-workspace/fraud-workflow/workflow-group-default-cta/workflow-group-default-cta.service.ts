import {
  Injectable,
  Logger,
  InternalServerErrorException,
  NotFoundException,
  HttpException,
} from '@nestjs/common';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { DataSource } from 'typeorm';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { WorkflowGroupDefaultCtaEntity } from './entities/workflow-group-default-cta.entity';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { Uuid } from 'src/common/types/common.type';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { applyPaginationAndColumns } from 'src/utils/offset-pagination';
import { plainToInstance } from 'class-transformer';
import { CreateWorkflowGroupDefaultCtaDto } from './dto/create-workflow-group-default-cta.dto';
import { WorkflowGroupDefaultCtaListDto } from './dto/workflow-group-default-cta-list.dto';
import { GroupLevelDefaultCta } from 'src/constants/enums/case-management/fraud-workflow.enums';

@Injectable()
export class WorkflowGroupDefaultCtaService {
  private readonly logger = new Logger(WorkflowGroupDefaultCtaService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async create(
    tenantConnection: DataSource,
    createData: CreateWorkflowGroupDefaultCtaDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const workflowGroupDefaultCtaRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          WorkflowGroupDefaultCtaEntity,
        );

      await workflowGroupDefaultCtaRepository.insert({
        ...createData,
        created: { id: user.id },
      });

      return {
        message: 'Workflow Group Default Cta Set Successfully',
      };
    } catch (error) {
      logError('Error setting Workflow Group Default Cta', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to set Workflow Group Default Cta',
      );
    }
  }

  async getAllDefaultCta(
    queryParam: QueryParamOptionsDto,
    tenantConnection: DataSource,
    workflowGroupId: Uuid,
  ): Promise<OffsetPaginatedDto<WorkflowGroupDefaultCtaListDto>> {
    try {
      const workflowGroupDefaultCtaRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          WorkflowGroupDefaultCtaEntity,
        );
      const query = workflowGroupDefaultCtaRepository
        .createQueryBuilder('workflowGroupDefaultCta')
        .leftJoinAndSelect('workflowGroupDefaultCta.created', 'created')
        .leftJoinAndSelect('workflowGroupDefaultCta.updated', 'updated')
        .select([
          'workflowGroupDefaultCta',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
        ])
        .where('workflowGroupDefaultCta.workflow_group_id = :id', {
          id: workflowGroupId,
        })
        .orderBy('workflowGroupDefaultCta.created_at', 'DESC');

      const [list, metaDto] =
        await applyPaginationAndColumns<WorkflowGroupDefaultCtaEntity>(
          query,
          queryParam,
          'workflowGroupDefaultCta',
          { skipCount: false, takeAll: false },
        );
      return new OffsetPaginatedDto(
        plainToInstance(WorkflowGroupDefaultCtaListDto, list, {
          excludeExtraneousValues: true,
        }),
        metaDto,
      );
    } catch (error) {
      this.logger.error('Error fetching Workflow Group Default Cta', error);
      throw new InternalServerErrorException(
        'Failed to retrieve Workflow Group Default Cta',
      );
    }
  }

  async deleteGroupDefaultCta(
    tenantConnection: DataSource,
    id: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const workflowGroupDefaultCtaRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          WorkflowGroupDefaultCtaEntity,
        );

      const result = await workflowGroupDefaultCtaRepository.delete({ id });

      if (result.affected === 0) {
        throw new NotFoundException(
          'Default Cta does not exist or already deleted',
        );
      }
      return { message: 'Workflow Group Default Cta deleted successfully' };
    } catch (error) {
      logError(`Error deleting Workflow Group Default Cta`, this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to delete Workflow Group Default Cta',
          );
    }
  }

  async getGroupDefaultCta(): Promise<CommonResponseDto> {
    try {
      return {
        data: Object.values(GroupLevelDefaultCta),
      };
    } catch (error) {
      logError('Error retreiving Group Level CTAs', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to retreive Group Level CTAs',
      );
    }
  }
}
