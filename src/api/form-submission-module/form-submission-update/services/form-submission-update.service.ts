import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { DataSource } from 'typeorm';
import { Uuid } from 'src/common/types/common.type';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { FormFieldValueDto } from '../../form-submission/dto/form-field-submission/form-field-value.dto';
import { FormSubmissionRolloverService } from 'src/api/form-submission-module/form-submission-roll-over/services/form-submission-rollover.service';
import { FormUpdateUtilsService } from './form-update-utils.service';
import { FormUpdateValidationService } from './form-update-validation.service';
import { UpdateFormSubmissionMultipartDto } from '../dto/update-form-submission-multipart.dto';
import { ValidationError } from 'class-validator';
import { extractValidationMessages } from 'src/utils/helper-functions/extract-validation-message.util';

@Injectable()
export class FormSubmissionUpdateService {
  private readonly logger = new Logger(FormSubmissionUpdateService.name);

  constructor(
    private readonly formUpdateUtilsService: FormUpdateUtilsService,
    private readonly formFieldSubmissionRolloverService: FormSubmissionRolloverService,
    private readonly formUpdateValidationService: FormUpdateValidationService,
  ) {}

  async updateFormSubmission(
    tenantConnection: DataSource,
    formSubmissionId: Uuid,
    isQuickAdd: boolean,
    updateFormBody: UpdateFormSubmissionMultipartDto,
    attachments: Express.Multer.File[] = [],
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const updateFormSubmission =
        await this.formUpdateUtilsService.validateFormUpdateData(
          updateFormBody,
        );

      const validatedMap: Map<Uuid, FormFieldValueDto> =
        await this.formUpdateValidationService.validateFormFieldsInput(
          queryRunner.manager,
          updateFormSubmission,
          isQuickAdd,
        );

      const { existingFormFieldSubmisionMap, submittedFormFields } =
        await this.formUpdateUtilsService.loadExistingSubmissions(
          queryRunner.manager,
          formSubmissionId,
        );

      const { updatePayload, insertPayload } =
        this.formUpdateUtilsService.buildUpdateAndInsertPayloads(
          updateFormSubmission.formFields,
          validatedMap,
          existingFormFieldSubmisionMap,
          formSubmissionId,
          user.id,
        );

      if (updatePayload.length > 0) {
        await this.formUpdateUtilsService.applyUpdates(
          queryRunner.manager,
          updatePayload,
          attachments,
          updateFormSubmission,
          existingFormFieldSubmisionMap,
          submittedFormFields,
          user,
        );
      }

      if (insertPayload.length > 0) {
        await this.formUpdateUtilsService.applyInserts(
          queryRunner.manager,
          insertPayload,
          attachments,
          updateFormSubmission,
          submittedFormFields,
          user,
        );
      }

      await this.formFieldSubmissionRolloverService.rollOverUpdate(
        queryRunner.manager,
        formSubmissionId,
        updateFormSubmission.formFields,
        user.id,
      );

      await queryRunner.commitTransaction();
      return {
        message: 'Form updated successfully',
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError('Error updating form', this.logger, error);

      if (Array.isArray(error) && error[0] instanceof ValidationError) {
        const messages = extractValidationMessages(error);
        throw new BadRequestException(
          `Validation failed: ${messages.join('; ')}`,
        );
      }

      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to update form');
    } finally {
      await queryRunner.release();
    }
  }
}
