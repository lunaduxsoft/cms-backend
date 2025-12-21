import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { DataSource } from 'typeorm';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { User } from 'src/utils/decorators/user.decorator';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { Uuid } from 'src/common/types/common.type';
import { NoticeService } from './services/notice.service';
import { NoticeSubmissionsParamDto } from './dto/notice-submission-param.dto';
import { FilesInterceptor } from '@nestjs/platform-express';
import { UploadNoticeDocumentDto } from './dto/documents/upload-notice-document.dto';
import { ApiParam } from '@nestjs/swagger';
import { GetNoticeDocumentParamDto } from './dto/documents/get-case-document-param.dto';
import { Permissions } from 'src/api/rbac/decorators/permissions.decorator';
import { PermissionKey } from 'src/constants/enums/permission.enums';
import { NoticeDocumentService } from './services/notice-document.service';
import { RbacGuard } from 'src/api/rbac/guards/rbac.guard';
import { FormSubmissionUpdateService } from 'src/api/form-submission-module/form-submission-update/services/form-submission-update.service';

@UseGuards(JwtAuthenticationGuard, TenantAuthGuard, RbacGuard)
@Controller('notice')
export class NoticeController {
  constructor(
    private readonly noticeService: NoticeService,
    private readonly noticeDocumentService: NoticeDocumentService,
    private readonly formSubmissionUpdateService: FormSubmissionUpdateService,
  ) {}

  @Permissions(PermissionKey.MODULES_NOTICE_WRITE)
  @UseInterceptors(FilesInterceptor('attachments'))
  @Post()
  async create(
    @TenantConnection() tenantConnection: DataSource,
    @Body() createNoticeBody: any,
    @UploadedFiles() attachments: Express.Multer.File[] = [],
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.noticeService.createNoticeSubmission(
      tenantConnection,
      createNoticeBody,
      attachments ?? [],
      user,
    );
  }

  @Permissions(PermissionKey.MODULES_NOTICE_READ)
  @Get()
  async getNoticeSubmissions(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParam: NoticeSubmissionsParamDto,
  ): Promise<CommonResponseDto> {
    return await this.noticeService.getNoticeSubmissions(
      tenantConnection,
      queryParam,
    );
  }

  @Permissions(PermissionKey.MODULES_NOTICE_WRITE)
  @Put('/:id')
  @UseInterceptors(FilesInterceptor('attachments'))
  async updateRecord(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) formSubmissionId: Uuid,
    @Query('isQuickAdd') isQuickAdd: boolean,
    @Body() updateFormBody: any,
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

  @Permissions(PermissionKey.MODULES_NOTICE_WRITE)
  @UseInterceptors(FilesInterceptor('files'))
  @Post('/document/upload')
  async upload(
    @TenantConnection() tenantConnection: DataSource,
    @UploadedFiles() files: Express.Multer.File[],
    @Body() noticeDocument: UploadNoticeDocumentDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.noticeDocumentService.uploadNoticeDocuments(
      tenantConnection,
      files,
      noticeDocument,
      user,
    );
  }

  @Permissions(PermissionKey.MODULES_NOTICE_DELETE)
  @Delete('/document/delete')
  async deleteDocument(
    @TenantConnection() tenantConnection: DataSource,
    @Query('noticeDocumentId') noticeDocumentId: Uuid,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    if (!noticeDocumentId) {
      throw new BadRequestException('File key is required');
    }
    return await this.noticeDocumentService.deleteNoticeDocument(
      tenantConnection,
      noticeDocumentId,
      user,
    );
  }

  @Permissions(PermissionKey.MODULES_NOTICE_READ)
  @Get('/document')
  @ApiParam({ name: 'id', type: 'String' })
  async getAll(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParam: GetNoticeDocumentParamDto,
  ): Promise<CommonResponseDto> {
    return await this.noticeDocumentService.getNoticeDocuments(
      tenantConnection,
      queryParam,
    );
  }
}
