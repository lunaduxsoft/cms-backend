import {
  Controller,
  Get,
  Param,
  UseGuards,
  ParseUUIDPipe,
  Post,
  Body,
  Res,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { ApiTags } from '@nestjs/swagger';
import { Uuid } from 'src/common/types/common.type';
import { User } from 'src/utils/decorators/user.decorator';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CaseFormSubmissionUploadService } from '../case-form-submission-bulk-upload/services/case-form-submission-upload.service';
import { FileInterceptor } from '@nestjs/platform-express';
import { CaseFormBulkUploadDto } from '../case-form-submission-bulk-upload/dto/case-form-submission-upload.dto';
import { BulkUploadEntityType } from 'src/constants/enums/system.enums';
import { ExcelRowsPipe } from 'src/common/pipes/excel-rows.pipe';
import { formSubmissionPreprocessor } from '../case-form-submission-bulk-upload/services/excel-preprocessor/form-excel-preprocessor.util';
import { CaseFormSubmissionRowDto } from '../case-form-submission-bulk-upload/dto/case-form-submission-row.dto';
import { ValidatedExcelResultDto } from 'src/common/dto/validated-excel-result.dto';
import { Response } from 'express';
import { CaseFormTemplateGenerationService } from './services/template-generation/case-form-template-generation.service';

@ApiTags()
@Controller()
@UseGuards(JwtAuthenticationGuard)
@UseGuards(TenantAuthGuard)
export class CaseFormSubmissionUploadController {
  constructor(
    private readonly caseFormSubmissionUploadService: CaseFormSubmissionUploadService,
    private readonly caseFormTemplateGenerationService: CaseFormTemplateGenerationService,
  ) {}

  @Get('form/bulk-upload-template/:formId')
  async generateBulkUploadTemplate(
    @TenantConnection() tenantConnection: DataSource,
    @Res() res: Response,
    @Param('formId', ParseUUIDPipe) formId: Uuid,
    @User() user: MinimalUserDto,
  ) {
    const { buffer, formName } =
      await this.caseFormTemplateGenerationService.generateFormTemplate(
        tenantConnection,
        formId,
        user,
      );

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${formName} Bulk Upload Template.xlsx"`,
    );

    return res.send(buffer);
  }

  @Post('form/bulk-upload')
  @UseInterceptors(FileInterceptor('file'))
  async bulkUploadFormSubmission(
    @TenantConnection() tenantConnection: DataSource,
    @UploadedFile(
      new ExcelRowsPipe(CaseFormSubmissionRowDto, {
        masterName: BulkUploadEntityType.FORM_SUBMISSION,
        preprocessor: formSubmissionPreprocessor,
      }),
    )
    validated: ValidatedExcelResultDto<CaseFormSubmissionRowDto>,
    @Body()
    body: CaseFormBulkUploadDto,
    @User() user: MinimalUserDto,
  ) {
    if (!validated.validRows.length && !validated.invalidRows.length) {
      throw new BadRequestException('Excel file is empty or invalid.');
    }

    return this.caseFormSubmissionUploadService.enqueueCaseFormBulkUpload(
      tenantConnection,
      validated.validRows,
      validated.invalidRows,
      body,
      user,
    );
  }
}
