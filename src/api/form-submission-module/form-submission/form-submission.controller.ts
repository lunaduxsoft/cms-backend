import {
  Controller,
  Get,
  Param,
  UseGuards,
  ParseUUIDPipe,
  Query,
  Post,
  Body,
  UseInterceptors,
  UploadedFiles,
  Delete,
} from '@nestjs/common';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { DataSource } from 'typeorm';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { ApiParam, ApiTags } from '@nestjs/swagger';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { Uuid } from 'src/common/types/common.type';
import { User } from 'src/utils/decorators/user.decorator';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CaseFormSubmissionListDto } from './dto/submitted-forms/case-form-submissions-list.dto';
import { GetCaseFormSubmissionsParamDto } from './dto/submitted-forms/case-form-submissions-params.dto';
import { FormSubmissionFetcherService } from './services/fetcher service/form-submission-fetcher.service';
import { FormSubmissionService } from './services/form-submission/form-submission.service';
import { FilesInterceptor } from '@nestjs/platform-express';
import { CreateFormSubmissionMultipartDto } from './dto/form-submission/create-form-submission-multipart.dto';
import { FormSubmissionWriteService } from './services/form-submission/form-submission-write.service';
import { GetCaseSubFormSubmissionsParamDto } from './dto/submitted-forms/case-sub-form-submissions-params.dto';
import { CreateSubFormSubmissionMultipartDto } from './dto/sub-form-submission/create-sub-form-submission-multipart.dto';
import { SubFormSubmissionWriteService } from './services/form-submission/sub-form-submission-write.service';
import { CheckUniqueValidateFieldDto } from './dto/form-submission/check-unique-validate-field.dto';

@ApiTags()
@Controller()
@UseGuards(JwtAuthenticationGuard)
@UseGuards(TenantAuthGuard)
export class FormSubmissionController {
  constructor(
    private readonly formSubmissionService: FormSubmissionService,
    private readonly formSubmissionFetcherService: FormSubmissionFetcherService,
    private readonly formSubmissionWriteService: FormSubmissionWriteService,
    private readonly subFormSubmissionWriteService: SubFormSubmissionWriteService,
  ) {}

  @Get('get-form-mapping/form-type-mapping/:caseFormTypeMappingId/:formTypeId')
  async getCaseFormMapping(
    @TenantConnection() tenantConnection: DataSource,
    @Param('caseFormTypeMappingId', ParseUUIDPipe) caseFormTypeMappingId: Uuid,
    @Param('formTypeId', ParseUUIDPipe) formTypeId: Uuid,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.formSubmissionService.getCaseFormMapping(
      tenantConnection,
      caseFormTypeMappingId,
      formTypeId,
      user,
    );
  }

  @Get('get-form/:id')
  async getFormDetailsById(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) formId: Uuid,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.formSubmissionService.getFormDetails(
      tenantConnection,
      formId,
      user,
    );
  }

  @Post('submit-case-form')
  @UseInterceptors(FilesInterceptor('attachments'))
  async submitCaseFormByFormMapping(
    @TenantConnection() tenantConnection: DataSource,
    @Body() formSubmissionBody: CreateFormSubmissionMultipartDto,
    @UploadedFiles() attachments: Express.Multer.File[],
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.formSubmissionWriteService.submitCaseFormByFormMapping(
      tenantConnection,
      formSubmissionBody,
      attachments,
      user,
    );
  }

  @Post('submit-case-sub-form')
  @UseInterceptors(FilesInterceptor('attachments'))
  async submitCaseSubFormByFormMapping(
    @TenantConnection() tenantConnection: DataSource,
    @Body() subFormSubmissionBody: CreateSubFormSubmissionMultipartDto,
    @UploadedFiles() attachments: Express.Multer.File[],
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.subFormSubmissionWriteService.submitSubform(
      tenantConnection,
      subFormSubmissionBody,
      attachments,
      user,
    );
  }

  @Get('case-form-submissions')
  async getCaseFormSubmissions(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParam: GetCaseFormSubmissionsParamDto,
  ): Promise<OffsetPaginatedDto<CaseFormSubmissionListDto>> {
    return await this.formSubmissionFetcherService.getCaseFormSubmissions(
      tenantConnection,
      queryParam,
    );
  }

  @Get('case-sub-form-submissions')
  async getCaseSubFormSubmissions(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParam: GetCaseSubFormSubmissionsParamDto,
  ): Promise<OffsetPaginatedDto<CaseFormSubmissionListDto>> {
    return await this.formSubmissionFetcherService.getCaseSubFormSubmissions(
      tenantConnection,
      queryParam,
    );
  }

  @Get('individual-form-submission/:formSubmissionId')
  async getFormSubmissionById(
    @TenantConnection() tenantConnection: DataSource,
    @Param('formSubmissionId', ParseUUIDPipe) formSubmissionId: Uuid,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.formSubmissionFetcherService.getFormSubmissionById(
      tenantConnection,
      formSubmissionId,
      user,
    );
  }

  @Delete(':formSubmissionId')
  @ApiParam({ name: 'formSubmissionId', type: 'String' })
  async deleteFormSubmission(
    @TenantConnection() tenantConnection: DataSource,
    @Param('formSubmissionId', ParseUUIDPipe) formSubmissionId: Uuid,
  ): Promise<CommonResponseDto> {
    return this.formSubmissionService.deleteFormSubmission(
      tenantConnection,
      formSubmissionId,
    );
  }

  @Post('form-submissions/validate-unique')
  async checkValidateUniqueField(
    @TenantConnection() tenantConnection: DataSource,
    @Body() validationData: CheckUniqueValidateFieldDto,
  ): Promise<CommonResponseDto> {
    return await this.formSubmissionService.fetchCasesWithSameFieldValue(
      tenantConnection,
      validationData,
    );
  }
}
