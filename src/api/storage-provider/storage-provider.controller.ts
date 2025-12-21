import { Controller, UseGuards, Get, Query, Res } from '@nestjs/common';
import * as path from 'path';
import { TenantAuthGuard } from '../multi-tenancy/guards/tenant.guard';
import { ApiTags } from '@nestjs/swagger';
import { StorageProviderService } from './storage-provider.service';
import { Response } from 'express';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';

@ApiTags()
@Controller('document')
@UseGuards(JwtAuthenticationGuard)
@UseGuards(TenantAuthGuard)
export class StorageProviderController {
  constructor(
    private readonly storageProviderService: StorageProviderService,
  ) {}

  @Get('download')
  async downloadDocument(@Query('key') key: string, @Res() res: Response) {
    const fileStream = await this.storageProviderService.downloadDocument(key);

    res.set({
      'Content-Type': 'application/octet-stream',
      'Content-Disposition': `attachment; filename="${path.basename(key)}"`,
    });

    fileStream.pipe(res);

    fileStream.on('error', (err) => {
      if (!res.headersSent) {
        res.status(500).send('File download error');
      }
    });
  }
}
