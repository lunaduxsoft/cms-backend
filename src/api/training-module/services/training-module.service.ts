import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { RepositoryProvider } from '../../multi-tenancy/repository-provider.service';
import { DataSource } from 'typeorm';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { CreateTrainingDto } from '../dto/create-training.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { TrainingEntity } from '../entity/training.entity';
import { TrainingDocumentService } from './training-document.service';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { applyPaginationAndColumns } from 'src/utils/offset-pagination';
import { plainToInstance } from 'class-transformer';
import { TrainingListDto } from '../dto/training-list.dto';
import { Uuid } from 'src/common/types/common.type';
import { TrainingDocumentEntity } from '../entity/training-document.entity';
import { UpdateTrainingDto } from '../dto/update-training.dto';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';

@Injectable()
export class TrainingModuleService {
  private readonly logger = new Logger(TrainingModuleService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    private readonly trainingDocumentService: TrainingDocumentService,
  ) {}

  async createTraining(
    tenantConnection: DataSource,
    createTraining: CreateTrainingDto,
    attachments: Express.Multer.File[] = [],
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      if (attachments.length === 0) {
        throw new BadRequestException('Please provide atleast one attachment');
      }
      const trainingRepository =
        queryRunner.manager.getRepository(TrainingEntity);

      const trainingResult = await trainingRepository.insert({
        ...createTraining,
        created_by: user.id,
      });

      this.trainingDocumentService.uploadTrainingDocuments(
        queryRunner.manager,
        attachments,
        trainingResult.identifiers[0].id,
        user,
      );

      await queryRunner.commitTransaction();

      return {
        message: 'Training created',
      };
    } catch (error) {
      logError('Error creating training record', this.logger, error);
      await queryRunner.rollbackTransaction();
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to create training record');
    } finally {
      await queryRunner.release();
    }
  }

  async getAllTrainings(
    tenantConnection: DataSource,
    queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<TrainingListDto>> {
    try {
      const trainingRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        TrainingEntity,
      );

      const query = await trainingRepository
        .createQueryBuilder('training')
        .leftJoinAndSelect('training.training_documents', 'training_documents')
        .leftJoinAndSelect('training.created', 'created')
        .leftJoinAndSelect('training.updated', 'updated')
        .select([
          'training',
          'training_documents.id',
          'training_documents.filename',
          'training_documents.key',
          'training_documents.mimetype',
          'training_documents.uploaded_at',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
        ])
        .orderBy('training.created_at', 'DESC');

      const [list, metaDto] = await applyPaginationAndColumns<TrainingEntity>(
        query,
        queryParam,
        'training',
        {
          skipCount: false,
          takeAll: false,
        },
      );

      this.logger.debug('list :', list);
      return new OffsetPaginatedDto(
        plainToInstance(TrainingListDto, list, {
          excludeExtraneousValues: true,
        }),
        metaDto,
      );
    } catch (error) {
      logError('Error fetching trainings', this.logger, error);
      throw new InternalServerErrorException('Failed to retrieve trainings');
    }
  }

  async updateTraining(
    tenantConnection: DataSource,
    trainingId: Uuid,
    updateData: UpdateTrainingDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const trainingRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        TrainingEntity,
      );

      const result = await trainingRepository.update(trainingId, {
        ...updateData,
        updated_by: user.id,
      });

      if (result.affected === 0) {
        throw new InternalServerErrorException('Request Status not updated');
      }

      return {
        message: 'Training updated',
      };
    } catch (error) {
      logError('Error updating training record', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to update training record');
    }
  }
}
