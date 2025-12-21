import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Uuid } from 'src/common/types/common.type';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { ApiParam, ApiTags, ApiQuery } from '@nestjs/swagger';
import { User } from 'src/utils/decorators/user.decorator';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { DataSource } from 'typeorm';
import { StatusDto } from 'src/common/dto/toggle-status.dto';
import { EmailTemplateService } from './services/email-template.service';
import { CreateEmailTemplateDto } from './dto/create-email-template.dto';
import { EmailTemplateListDto } from './dto/email-template-list.dto';
import { UpdateEmailTemplateDto } from './dto/update-email-template.dto';
import { EmailTemplateDto } from './dto/email-template.dto';
import { PlaceholderResponseDto } from './dto/placeholder-response.dto';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { EmailTemplateType } from 'src/constants/enums/system.enums';
import { TemplateTypeDto } from './dto/template-type.dto';

@ApiTags('email-template')
@Controller({ path: 'email-template' })
@UseGuards(JwtAuthenticationGuard)
@UseGuards(TenantAuthGuard)
export class EmailTemplateController {
  constructor(private readonly emailTemplateService: EmailTemplateService) {}

  @Post()
  async create(
    @TenantConnection() tenantConnection: DataSource,
    @Body() createData: CreateEmailTemplateDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.emailTemplateService.create(
      tenantConnection,
      createData,
      user,
    );
  }

  @Get()
  async getAll(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<EmailTemplateListDto>> {
    return await this.emailTemplateService.getAll(tenantConnection, queryParam);
  }

  @Get('template-types')
  async getTemplateTypes(): Promise<{ data: TemplateTypeDto[] }> {
    return await this.emailTemplateService.getTemplateTypes();
  }

  @Get('placeholders/:templateType')
  @ApiParam({ name: 'templateType', enum: EmailTemplateType })
  async getPlaceholders(
    @Param('templateType') templateType: EmailTemplateType,
  ): Promise<{ data: PlaceholderResponseDto }> {
    return await this.emailTemplateService.getPlaceholders(templateType);
  }

  @Get(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async getById(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.emailTemplateService.getById(tenantConnection, id);
  }

  @Put(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async update(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
    @Body() updateData: UpdateEmailTemplateDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.emailTemplateService.update(
      tenantConnection,
      id,
      updateData,
      user,
    );
  }

  @Patch('toggle-status')
  async toggleStatus(
    @TenantConnection() tenantConnection: DataSource,
    @Body() ids: StatusDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return this.emailTemplateService.toggleStatus(tenantConnection, ids, user);
  }
}
