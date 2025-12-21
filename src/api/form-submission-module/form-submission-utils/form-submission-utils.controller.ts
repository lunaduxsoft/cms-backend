import {
  BadRequestException,
  Controller,
  Delete,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { User } from 'src/utils/decorators/user.decorator';
import { DataSource } from 'typeorm';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { FormSubmissionAttachmentService } from './services/form-submission-attachments.service';
import { Uuid } from 'src/common/types/common.type';

@ApiTags('form-utils')
@Controller({ path: 'form-utils' })
@UseGuards(JwtAuthenticationGuard, TenantAuthGuard)
export class FormSubmissionUtilsController {
  constructor(
    private readonly formSubmissionAttachmentService: FormSubmissionAttachmentService,
  ) {}

  @Delete('attachment/delete')
  async deleteDocument(
    @TenantConnection() tenantConnection: DataSource,
    @Query('formFieldAttachmentId') formFieldAttachmentId: Uuid,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    if (!formFieldAttachmentId) {
      throw new BadRequestException('Attachment Id is required');
    }

    return await this.formSubmissionAttachmentService.deleteFormAttachment(
      tenantConnection,
      formFieldAttachmentId,
      user,
    );
  }
}
