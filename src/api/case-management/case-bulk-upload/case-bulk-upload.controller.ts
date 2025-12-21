import {
  BadRequestException,
  Body,
  Controller,
  Post,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { ApiTags } from '@nestjs/swagger';
import { RbacGuard } from '../../rbac/guards/rbac.guard';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { DataSource } from 'typeorm';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { CaseTemplateGenerationService } from './services/template-generation/case-template-generation.service';
import { FormInputInterface } from 'src/common/interface/form-input.interface';
import { User } from 'src/utils/decorators/user.decorator';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { Response } from 'express';
import { FileInterceptor } from '@nestjs/platform-express';
import { CaseBulkUploadService } from './services/upload/case-bulk-upload.service';

@ApiTags('case-bulk-upload')
@Controller('case-bulk-upload')
@UseGuards(JwtAuthenticationGuard, TenantAuthGuard, RbacGuard)
export class CaseBulkUploadController {
  constructor(
    private readonly caseTemplateGenerationService: CaseTemplateGenerationService,
    private readonly caseBulkUploadService: CaseBulkUploadService,
  ) {}

  @Post('/generate-template')
  async generateCaseTemplate(
    @TenantConnection() tenantConnection: DataSource,
    @Res() res: Response,
    @Body() formInput: FormInputInterface,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const { buffer } =
      await await this.caseTemplateGenerationService.generateFormTemplate(
        tenantConnection,
        formInput,
        user,
      );

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="Case Bulk Upload Template.xlsx"`,
    );

    return res.send(buffer);
  }

  @Post()
  @UseInterceptors(FileInterceptor('file'))
  async bulkUploadCases(
    @TenantConnection() tenantConnection: DataSource,
    @UploadedFile() file: Express.Multer.File,
    @User()
    user: MinimalUserDto,
  ) {
    await this.caseBulkUploadService.parseCaseBulkUpload(
      tenantConnection,
      file,
      user,
    );
  }
}
