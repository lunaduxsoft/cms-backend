import {
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import path from 'path';
import pMap from 'p-map';
import { RequestDocumentEntity } from 'src/api/request-management/request-document/entities/request-document.entity';
import { StorageProvider } from 'src/api/storage-provider/interface/storage-provider.interface';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { DataSource, EntityManager } from 'typeorm';
import { TrainingDocumentEntity } from '../entity/training-document.entity';
import { Uuid } from 'src/common/types/common.type';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';

@Injectable()
export class TrainingDocumentService {
  private readonly logger = new Logger(TrainingDocumentService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    @Inject('STORAGE_PROVIDER')
    private readonly storageProvider: StorageProvider,
  ) {}

  async uploadTrainingDocuments(
    querRunnerManager: EntityManager,
    files: Express.Multer.File[],
    trainingId: Uuid,
    user: MinimalUserDto,
  ) {
    try {
      await pMap(
        files,
        async (file) => {
          const docResult = await querRunnerManager.insert(
            TrainingDocumentEntity,
            {
              training_id: trainingId,
              filename: file.originalname,
              mimetype: file.mimetype,
              size: file.size,
              uploaded: { id: user.id },
            },
          );

          const docId = docResult.identifiers[0].id;
          const folderPath = `training/documents`;
          const extension = path.extname(file.originalname);
          const key = `${folderPath}/${docId}${extension}`;

          await this.storageProvider.uploadFile(
            key,
            file.buffer,
            file.size,
            file.mimetype,
          );

          await querRunnerManager.update(TrainingDocumentEntity, docId, {
            key,
          });
        },
        { concurrency: 5 }, // Limit parallelism to 5 files at a time
      );
    } catch (error) {
      // Clean up orphaned uploads
      logError('Error uploading Training Documents : ', this.logger, error);

      throw new InternalServerErrorException(
        'Failed to upload Training Documents',
      );
    }
  }

  async deleteTrainingDocument(
    tenantConnection: DataSource,
    trainingDocumentId: Uuid,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const trainingDocumentRepository = queryRunner.manager.getRepository(
        TrainingDocumentEntity,
      );

      const requestDocument = await trainingDocumentRepository
        .createQueryBuilder('trainingDocument')
        .select([
          'trainingDocument.id',
          'trainingDocument.training_id',
          'trainingDocument.key',
        ])
        .where('trainingDocument.id = :id', { id: trainingDocumentId })
        .getOne();

      await this.storageProvider.deleteFile(requestDocument.key);

      await queryRunner.manager.delete(TrainingDocumentEntity, {
        id: trainingDocumentId,
      });

      await queryRunner.commitTransaction();
      return {
        message: 'File deleted sucessfully',
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError('Error deleting file : ', this.logger, error);
      throw new InternalServerErrorException('Failed to delete file');
    } finally {
      await queryRunner.release();
    }
  }
}
