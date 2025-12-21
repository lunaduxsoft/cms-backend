import {
  BadRequestException,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import * as path from 'path';
import { Uuid } from 'src/common/types/common.type';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { DataSource, EntityManager } from 'typeorm';
import pMap from 'p-map';
import { StorageProvider } from 'src/api/storage-provider/interface/storage-provider.interface';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { CreateFormSubmissionDto } from '../../form-submission/dto/form-submission/create-form-submission.dto';
import { FormFieldSubmissionAttachmentEntity } from '../../form-submission/entities/form-field-submission-attachments.entity';

@Injectable()
export class FormSubmissionAttachmentService {
  private readonly logger = new Logger(FormSubmissionAttachmentService.name);
  constructor(
    @Inject('STORAGE_PROVIDER')
    private readonly storageProvider: StorageProvider,
  ) {}

  async processFormAttachments(
    formFields: CreateFormSubmissionDto['formFields'],
    uploadedFiles: Express.Multer.File[],
    caseId: Uuid,
    fieldIdToSubmissionId: Record<string, string>,
    queryRunnerManager: EntityManager,
    userId: Uuid,
  ) {
    if (!uploadedFiles?.length) return;

    const uploadedKeys: string[] = [];
    try {
      const formFieldAttachmentRepository = queryRunnerManager.getRepository(
        FormFieldSubmissionAttachmentEntity,
      );

      const expectedFiles: { fieldId: string; filename: string }[] = [];
      formFields.forEach((field) => {
        field.filenames?.forEach((name) =>
          expectedFiles.push({ fieldId: field.form_field_id, filename: name }),
        );
      });

      const jobs = expectedFiles.map(({ fieldId, filename }) => {
        const file = uploadedFiles.find(
          (f) =>
            this.fixMulterFilename(f.originalname) ===
            this.fixMulterFilename(filename),
        );
        if (!file) {
          throw new BadRequestException(
            `Missing uploaded file for "${filename}"`,
          );
        }
        return { fieldId, file };
      });

      await pMap(
        jobs,
        async ({ fieldId, file }) => {
          const submissionId = fieldIdToSubmissionId[fieldId];
          if (!submissionId) {
            throw new BadRequestException(
              `Invalid form field ID for attachment: ${fieldId}`,
            );
          }

          const insertRes = await formFieldAttachmentRepository.insert({
            form_field_submission_id: submissionId,
            filename: file.originalname,
            mimetype: file.mimetype,
            size: file.size,
            uploaded: { id: userId },
          });

          const attachmentId = insertRes.identifiers[0].id;
          const folderPath = `cases/${caseId}/form-attachments`;
          const extension = path.extname(file.originalname);
          const key = `${folderPath}/${attachmentId}${extension}`;

          await this.storageProvider.uploadFile(
            key,
            file.buffer,
            file.size,
            file.mimetype,
          );

          await formFieldAttachmentRepository.update(attachmentId, { key });
        },
        { concurrency: 5 },
      );
    } catch (error) {
      logError('Error Uploading attachments ', this.logger, error);
      // Clean up orphaned uploads if any S3 files were already uploaded
      for (const key of uploadedKeys) {
        try {
          await this.storageProvider.deleteFile(key);
        } catch (cleanupErr) {
          this.logger.error(
            `Failed to clean up uploaded file: ${key}`,
            cleanupErr,
          );
        }
      }
      throw new InternalServerErrorException(
        'Failed to upload one or more attachments',
      );
    }
  }

  private fixMulterFilename(filename: string): string {
    let fixed = Buffer.from(filename, 'binary').toString('utf8');

    fixed = fixed.replace(/[/\u202F\u00A0]/g, ' ');

    return fixed.normalize('NFC');
  }

  async deleteFormAttachment(
    tenantConnection: DataSource,
    formFieldAttachmentId: Uuid,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const formFieldAttachmentRepository = queryRunner.manager.getRepository(
        FormFieldSubmissionAttachmentEntity,
      );

      const formFieldAttachment = await formFieldAttachmentRepository
        .createQueryBuilder('formFieldAttachment')
        .select(['formFieldAttachment.id', 'formFieldAttachment.key'])
        .where('formFieldAttachment.id = :id', { id: formFieldAttachmentId })
        .getOne();

      await this.storageProvider.deleteFile(formFieldAttachment.key);

      await queryRunner.manager.delete(FormFieldSubmissionAttachmentEntity, {
        id: formFieldAttachmentId,
      });

      await queryRunner.commitTransaction();
      return {
        message: 'Attachment deleted sucessfully',
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError('Error deleting attachment : ', this.logger, error);
      throw new InternalServerErrorException('Failed to delete attachment');
    } finally {
      await queryRunner.release();
    }
  }
}
