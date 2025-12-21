import { DataSource } from 'typeorm';
import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Uuid } from 'src/common/types/common.type';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { FormDto } from 'src/api/forms-and-fields/form/dto/form.dto';
import { plainToInstance } from 'class-transformer';
import { FormFetcherService } from '../fetcher service/form-fetcher.service';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { FormSubmissionEntity } from '../../entities/form-submission.entity';
import { CheckUniqueValidateFieldDto } from '../../dto/form-submission/check-unique-validate-field.dto';
import { FormFieldSubmissionEntity } from '../../entities/form-field-submission.entity';

@Injectable()
export class FormSubmissionService {
  private readonly logger = new Logger(FormSubmissionService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    private readonly formFetcherService: FormFetcherService,
  ) {}

  async getCaseFormMapping(
    tenantConnection: DataSource,
    caseFormTypeMappingId: Uuid,
    formTypeId: Uuid,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const formsByFormType = await this.formFetcherService.loadCaseFormMapping(
        tenantConnection,
        caseFormTypeMappingId,
        formTypeId,
        user.id,
      );

      return {
        data: formsByFormType,
      };
    } catch (error) {
      logError(`Error fetching forms `, this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to fetch forms');
    }
  }

  async getFormDetails(
    tenantConnection: DataSource,
    formId: Uuid,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const form = await this.formFetcherService.getFormById(
        tenantConnection,
        formId,
        user.id,
      );

      return {
        data: plainToInstance(FormDto, form, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      logError(`Error fetching form`, this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to fetch form');
    }
  }

  async deleteFormSubmission(
    tenantConnection: DataSource,
    formSubmissionId: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const formSubmissionRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        FormSubmissionEntity,
      );

      const result = await formSubmissionRepository.delete(formSubmissionId);

      if (result.affected === 0) {
        throw new NotFoundException(
          'Form Submission does not exist or already deleted',
        );
      }

      return { message: 'Form Submission deleted' };
    } catch (error) {
      this.logger.error(`Error deleting Form Submission`, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to delete Form Submission');
    }
  }

  async fetchCasesWithSameFieldValue(
    tenantConnection: DataSource,
    validationData: CheckUniqueValidateFieldDto,
  ): Promise<CommonResponseDto> {
    try {
      const formFieldSubmissionRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          FormFieldSubmissionEntity,
        );

      const cases = await formFieldSubmissionRepository
        .createQueryBuilder('formFieldSubmission')
        .innerJoin('formFieldSubmission.form_field', 'form_field')
        .innerJoin('form_field.field', 'field')
        .innerJoin('formFieldSubmission.form_submission', 'form_submission')
        .innerJoin('form_submission.case', 'case')
        .select('case.case_id', 'case_id')
        .where('form_field.field_id = :fieldId', {
          fieldId: validationData.field_id,
        })
        .andWhere('CAST(formFieldSubmission.rawValue AS TEXT) = :value', {
          value: validationData.rawValue,
        })
        .andWhere('case.id != :currentCaseId', {
          currentCaseId: validationData.case_id,
        })
        .getRawMany();

      return {
        data: cases.map((r) => r.case_id),
      };
    } catch (error) {
      logError(`Error validating unique field values `, this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to validate unique field values',
          );
    }
  }
}
