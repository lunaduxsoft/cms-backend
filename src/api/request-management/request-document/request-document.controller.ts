import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { Uuid } from 'src/common/types/common.type';
import { ApiTags } from '@nestjs/swagger';
import { User } from 'src/utils/decorators/user.decorator';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { DataSource } from 'typeorm';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { FilesInterceptor } from '@nestjs/platform-express';
import { RequestDocumentService } from './services/request-document.service';
import { UploadRequestDocumentDto } from './dto/upload-request-document.dto';
import { RequestDocumentQueryParamsDto } from './dto/request-document-params.dto';

@ApiTags('request-document')
@Controller({ path: 'request-document' })
@UseGuards(JwtAuthenticationGuard, TenantAuthGuard)
export class RequestDocumentController {
  constructor(
    private readonly requestDocumentService: RequestDocumentService,
  ) {}

  // @Permissions(PermissionKey.MODULES_INVESTIGATION_WRITE)
  @UseInterceptors(FilesInterceptor('files'))
  @Post('/upload')
  async upload(
    @TenantConnection() tenantConnection: DataSource,
    @UploadedFiles() files: Express.Multer.File[],
    @Body() uploadRequestDocument: UploadRequestDocumentDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.requestDocumentService.uploadRequestDocuments(
      tenantConnection,
      files,
      uploadRequestDocument,
      user,
    );
  }

  @Get()
  async getAll(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParam: RequestDocumentQueryParamsDto,
  ): Promise<CommonResponseDto> {
    return await this.requestDocumentService.getRequestDocuments(
      tenantConnection,
      queryParam,
    );
  }

  // @Permissions(PermissionKey.MODULES_INVESTIGATION_DELETE)
  @Delete('delete/:requestDocumentId')
  async deleteDocument(
    @TenantConnection() tenantConnection: DataSource,
    @Param('requestDocumentId', ParseUUIDPipe) requestDocumentId: Uuid,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.requestDocumentService.deleteRequestDocument(
      tenantConnection,
      requestDocumentId,
      user,
    );
  }
}
