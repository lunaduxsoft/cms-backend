import {
  Body,
  Controller,
  Param,
  ParseUUIDPipe,
  Put,
  Query,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { FilesInterceptor } from '@nestjs/platform-express';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { User } from 'src/utils/decorators/user.decorator';
import { DataSource } from 'typeorm';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { FormSubmissionUpdateService } from './services/form-submission-update.service';
import { Uuid } from 'src/common/types/common.type';
import { UpdateFormSubmissionMultipartDto } from './dto/update-form-submission-multipart.dto';

@ApiTags()
@Controller()
@UseGuards(JwtAuthenticationGuard)
@UseGuards(TenantAuthGuard)
export class FormSubmissionUpdateController {
  constructor(
    private readonly formSubmissionUpdateService: FormSubmissionUpdateService,
  ) {}

  @Put('update-form-submission/:id')
  @UseInterceptors(FilesInterceptor('attachments'))
  async updateFormSubmission(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) formSubmissionId: Uuid,
    @Query('isQuickAdd') isQuickAdd: boolean,
    @Body() updateFormBody: UpdateFormSubmissionMultipartDto,
    @UploadedFiles() attachments: Express.Multer.File[],
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.formSubmissionUpdateService.updateFormSubmission(
      tenantConnection,
      formSubmissionId,
      isQuickAdd,
      updateFormBody,
      attachments,
      user,
    );
  }
}
