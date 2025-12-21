import {
  Post,
  Param,
  Body,
  Res,
  HttpException,
  Controller,
  UseGuards,
} from '@nestjs/common';
import { ApiParam } from '@nestjs/swagger';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { DataSource } from 'typeorm';
import { CaseDownloadDto } from './dto/case-download.dto';
import { CaseDownloadService } from './services/case-download.service';
import { Response } from 'express';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { RbacGuard } from 'src/api/rbac/guards/rbac.guard';

@Controller('case')
@UseGuards(JwtAuthenticationGuard, TenantAuthGuard, RbacGuard)
export class CaseDownloadController {
  constructor(private readonly caseDownloadService: CaseDownloadService) {}

  @Post('download-fmr/:id')
  @ApiParam({ name: 'id', type: 'String' })
  async downloadFMR(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id') caseReferenceId: string,
    @Body() downloadForms: CaseDownloadDto,
    @Res() res: Response,
  ): Promise<void> {
    try {
      const { buffer, filename } = await this.caseDownloadService.downloadFMR(
        tenantConnection,
        caseReferenceId,
        downloadForms,
      );

      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      );
      res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${filename}"`,
      );
      res.send(buffer);
    } catch (error) {
      res
        .status(error instanceof HttpException ? error.getStatus() : 500)
        .json({
          statusCode: error instanceof HttpException ? error.getStatus() : 500,
          message:
            error instanceof HttpException
              ? error.message
              : 'Failed to download FMR. Please try again later.',
        });
    }
  }
}
