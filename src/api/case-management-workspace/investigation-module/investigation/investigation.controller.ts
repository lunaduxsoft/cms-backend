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
import { InvestigationService } from './services/investigation.service';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { DataSource } from 'typeorm';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { User } from 'src/utils/decorators/user.decorator';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { Uuid } from 'src/common/types/common.type';
import { Permissions } from 'src/api/rbac/decorators/permissions.decorator';
import { PermissionKey } from 'src/constants/enums/permission.enums';
import { ApiParam } from '@nestjs/swagger';
import { FilesInterceptor } from '@nestjs/platform-express';
import { InvestigationDocumentService } from './services/investigation-document.service';
import { UploadInvestigationDocumentDto } from './dto/upload-investigation-document.dto';
import { GetFormSubmissionsParamDto } from 'src/api/form-utils/dto/get-form-submissions-param.dto';
import { RbacGuard } from 'src/api/rbac/guards/rbac.guard';
import { CreateInvestigationMultipartDto } from './dto/create-investigation-multipart.dto';
import { FormSubmissionUpdateService } from 'src/api/form-submission-module/form-submission-update/services/form-submission-update.service';

@UseGuards(JwtAuthenticationGuard, TenantAuthGuard, RbacGuard)
@Controller('investigation')
export class InvestigationController {
  constructor(
    private readonly investigationService: InvestigationService,
    private readonly investigationDocumentService: InvestigationDocumentService,

    private readonly formSubmissionUpdateService: FormSubmissionUpdateService,
  ) {}

  @Permissions(PermissionKey.MODULES_INVESTIGATION_WRITE)
  @Post('/submit')
  @UseInterceptors(FilesInterceptor('attachments'))
  async create(
    @TenantConnection() tenantConnection: DataSource,
    @Body() createInvestigationBody: CreateInvestigationMultipartDto,
    @UploadedFiles() attachments: Express.Multer.File[],
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.investigationService.createInvestigationSubmission(
      tenantConnection,
      createInvestigationBody,
      attachments ?? [],
      user,
    );
  }

  @Permissions(PermissionKey.MODULES_INVESTIGATION_READ)
  @Get('/submission')
  async getInvestigation(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParam: GetFormSubmissionsParamDto,
  ): Promise<CommonResponseDto> {
    return await this.investigationService.getInvestigationSubmission(
      tenantConnection,
      queryParam,
    );
  }

  @Permissions(PermissionKey.MODULES_INVESTIGATION_WRITE)
  @Put('update-form/:id')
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

  @Permissions(PermissionKey.MODULES_INVESTIGATION_WRITE)
  @Delete(':investigationMappingId')
  @ApiParam({ name: 'investigationMappingId', type: 'String' })
  async delete(
    @TenantConnection() tenantConnection: DataSource,
    @Param('investigationMappingId', ParseUUIDPipe)
    investigationMappingId: Uuid,
  ): Promise<CommonResponseDto> {
    return this.investigationService.deleteInvestigationSubmission(
      tenantConnection,
      investigationMappingId,
    );
  }

  @Permissions(PermissionKey.MODULES_INVESTIGATION_WRITE)
  @UseInterceptors(FilesInterceptor('files'))
  @Post('/upload')
  async upload(
    @TenantConnection() tenantConnection: DataSource,
    @UploadedFiles() files: Express.Multer.File[],
    @Body() investigationDoc: UploadInvestigationDocumentDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.investigationDocumentService.uploadInvestigationDocuments(
      tenantConnection,
      investigationDoc,
      files,
      user,
    );
  }

  @Get('document/:investigationMappingId')
  @ApiParam({ name: 'id', type: 'String' })
  async getAll(
    @TenantConnection() tenantConnection: DataSource,
    @Param('investigationMappingId', ParseUUIDPipe)
    investigationMappingId: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.investigationDocumentService.getInvestigationDocuments(
      tenantConnection,
      investigationMappingId,
    );
  }

  @Permissions(PermissionKey.MODULES_INVESTIGATION_DELETE)
  @Delete('document/delete/:investigationDocumentId')
  async deleteDocument(
    @TenantConnection() tenantConnection: DataSource,
    @Query('investigationDocumentId') investigationDocumentId: Uuid,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    if (!investigationDocumentId) {
      throw new BadRequestException('Document Id is required');
    }
    return await this.investigationDocumentService.deleteInvestigationDocument(
      tenantConnection,
      investigationDocumentId,
      user,
    );
  }
}
