import {
  Controller,
  Get,
  Patch,
  Body,
  UseGuards,
  Post,
  UseInterceptors,
  Delete,
  UploadedFile,
} from '@nestjs/common';
import { OrganizationProfileService } from './organization-profile.service';
import { UpdateOrganizationProfileDto } from './dto/update-organization-profile.dto';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { ApiTags } from '@nestjs/swagger';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { DataSource } from 'typeorm';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { User } from 'src/utils/decorators/user.decorator';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { FileInterceptor } from '@nestjs/platform-express';

@ApiTags('organization-profile')
@Controller({ path: 'organization-profile' })
@UseGuards(JwtAuthenticationGuard)
@UseGuards(TenantAuthGuard)
export class OrganizationProfileController {
  constructor(
    private readonly organizationProfileService: OrganizationProfileService,
  ) {}

  @Get()
  async get(
    @TenantConnection() tenantConnection: DataSource,
  ): Promise<CommonResponseDto> {
    return await this.organizationProfileService.get(tenantConnection);
  }

  @Patch()
  async update(
    @TenantConnection() tenantConnection: DataSource,
    @Body() updateDto: UpdateOrganizationProfileDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.organizationProfileService.update(
      tenantConnection,
      updateDto,
      user,
    );
  }

  @UseInterceptors(FileInterceptor('file'))
  @Post('/logo/upload')
  async upload(
    @TenantConnection() tenantConnection: DataSource,
    @UploadedFile() file: Express.Multer.File,
  ): Promise<CommonResponseDto> {
    return await this.organizationProfileService.uploadLogo(
      tenantConnection,
      file,
    );
  }

  @Delete('/logo/delete')
  async deleteLogo(
    @TenantConnection() tenantConnection: DataSource,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.organizationProfileService.deleteLogo(tenantConnection);
  }
}
