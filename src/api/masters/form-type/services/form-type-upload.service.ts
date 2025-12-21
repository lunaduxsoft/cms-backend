import { InjectQueue } from '@nestjs/bullmq';
import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { Queue } from 'bullmq';
import { BulkUploadAuditLogService } from 'src/api/bulk-upload-audit/bulk-upload-audit-log/bulk-upload-audit-log.service';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { ExcelRowAuditLogErrorDto } from 'src/common/dto/validated-excel-result.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { DataSource } from 'typeorm';
import { FormTypeBulkUploadRowDto } from '../dto/form-type-bulk-upload.dto';
import { FormTypeEntity } from '../entities/form-type.entity';

@Injectable()
export class FormTypeBulkUploadService {
  private readonly logger = new Logger(FormTypeBulkUploadService.name);

  constructor(
    @InjectQueue('bulk-upload-form-type')
    private readonly formTypeQueue: Queue,
    private readonly bulkUploadAuditLogService: BulkUploadAuditLogService,
  ) {}

  async bulkUploadFormType(
    tenantConnection: DataSource,
    tenantSchema: string,
    validRows: FormTypeBulkUploadRowDto[],
    invalidRows: ExcelRowAuditLogErrorDto[],
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      if (invalidRows.length) {
        await this.bulkUploadAuditLogService.log(
          tenantConnection,
          invalidRows,
          user,
        );
      }

      if (validRows.length === 0) {
        throw new BadRequestException('No Valid Rows');
      }

      await this.formTypeQueue.add('bulk-upload-form-type', {
        tenantSchema,
        rows: validRows,
        user,
      });

      return {
        message: `Bulk upload initiated. Valid rows queued: ${validRows.length}, Errors: ${invalidRows.length}`,
      };
    } catch (error) {
      logError('Failed to queue bulk form type upload', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to queue bulk upload. Please try again.',
      );
    }
  }

  async processBulkFormTypeRows(
    tenantConnection: DataSource,
    rows: FormTypeBulkUploadRowDto[],
    user: MinimalUserDto,
  ): Promise<void> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    const failedAuditLogs: ExcelRowAuditLogErrorDto[] = [];
    try {
      const formTypeRepository =
        queryRunner.manager.getRepository(FormTypeEntity);

      for (const row of rows) {
        const { action_type, name, master_name, rowNumber, ...rest } = row;
        const existing = await formTypeRepository.findOne({
          where: { name },
          select: ['id'],
        });

        if (action_type === 'INSERT') {
          if (existing) {
            failedAuditLogs.push({
              entityType: master_name || 'Form Type',
              rowNumber: rowNumber, // +2 if header starts from row 1
              // rowData: row,
              errorMessage: `Form Type "${name}" already exists.`,
            });
            continue;
          }

          await formTypeRepository.insert({
            ...rest,
            created: { id: user.id },
          });
        } else if (action_type === 'UPDATE') {
          if (!existing) {
            failedAuditLogs.push({
              entityType: master_name || 'Form Type',
              rowNumber: rowNumber,
              // rowData: row,
              errorMessage: `Form Type "${name}" does not exist, so couldnt be updated.`,
            });
            continue;
          }
          await formTypeRepository.update(
            { name },
            { ...rest, updated: { id: user.id } },
          );
        } else {
          failedAuditLogs.push({
            entityType: master_name || 'Form Type',
            rowNumber: row.rowNumber,
            // rowData: row,
            errorMessage: `Invalid action type "${action_type}".`,
          });
        }
      }

      await queryRunner.commitTransaction();
      if (failedAuditLogs.length > 0) {
        await this.bulkUploadAuditLogService.log(
          tenantConnection,
          failedAuditLogs,
          user,
        );
      }
    } catch (error) {
      await queryRunner.rollbackTransaction();
      if (failedAuditLogs.length > 0) {
        await this.bulkUploadAuditLogService.log(
          tenantConnection,
          failedAuditLogs,
          user,
        );
      }
      logError('Bulk form Type upsert from queue failed', this.logger, error);
      throw error instanceof BadRequestException
        ? error
        : new InternalServerErrorException('Bulk operation failed');
    } finally {
      await queryRunner.release();
    }
  }
}
