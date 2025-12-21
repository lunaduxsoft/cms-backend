import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Post,
  Query,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { Uuid } from 'src/common/types/common.type';
import { ApiParam, ApiTags } from '@nestjs/swagger';
import { User } from 'src/utils/decorators/user.decorator';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { DataSource } from 'typeorm';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { CaseDocumentService } from './case-document.service';
import { FilesInterceptor } from '@nestjs/platform-express';
import { GetPreSignedUploadURL } from './dto/get-presigned-url.dto';
import { ConfirmPresignedUploadDto } from './dto/confirm-presigned-upload.dto';
import { UploadCaseDocumentDto } from './dto/upload-case-document.dto';
import { GetCaseDocumentParamDto } from './dto/get-case-document-param.dto';

@ApiTags('case-document')
@Controller({ path: 'case-document' })
@UseGuards(JwtAuthenticationGuard)
@UseGuards(TenantAuthGuard)
export class CaseDocumentController {
  constructor(private readonly caseDocumentService: CaseDocumentService) {}

  @UseInterceptors(FilesInterceptor('files'))
  @Post('/upload')
  async upload(
    @TenantConnection() tenantConnection: DataSource,
    @UploadedFiles() files: Express.Multer.File[],
    @Body() caseDocument: UploadCaseDocumentDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.caseDocumentService.uploadDocuments(
      tenantConnection,
      files,
      caseDocument,
      user,
    );
  }

  @Delete('delete')
  async deleteDocument(
    @TenantConnection() tenantConnection: DataSource,
    @Query('caseDocumentId') caseDocumentId: Uuid,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    if (!caseDocumentId) {
      throw new BadRequestException('Document Id is required');
    }

    return await this.caseDocumentService.deleteCaseDocument(
      tenantConnection,
      caseDocumentId,
      user,
    );
  }

  @Post('presigned-upload-url')
  async getPresignedUploadUrl(
    @Body() dto: GetPreSignedUploadURL,
  ): Promise<CommonResponseDto> {
    return this.caseDocumentService.getPresignedUploadUrl(dto);
  }

  @Post('confirm-upload')
  async confirmUpload(
    @TenantConnection() tenantConnection: DataSource,
    @Body() confirmPresignedUpload: ConfirmPresignedUploadDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return this.caseDocumentService.confirmPresignedUpload(
      tenantConnection,
      confirmPresignedUpload,
      user,
    );
  }

  @Get()
  @ApiParam({ name: 'id', type: 'String' })
  async getAll(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParam: GetCaseDocumentParamDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.caseDocumentService.getCaseDocuments(
      tenantConnection,
      queryParam,
      user,
    );
  }
}
