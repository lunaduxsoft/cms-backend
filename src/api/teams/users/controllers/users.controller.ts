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
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { ApiParam } from '@nestjs/swagger';
import { Uuid } from 'src/common/types/common.type';
import { User } from 'src/utils/decorators/user.decorator';
import { StatusDto } from 'src/common/dto/toggle-status.dto';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { DataSource } from 'typeorm';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { FileInterceptor } from '@nestjs/platform-express';
import { TenantSchema } from 'src/utils/decorators/tenant-schema.decorator';
import { ExcelRowsPipe } from 'src/common/pipes/excel-rows.pipe';
import { ValidatedExcelResultDto } from 'src/common/dto/validated-excel-result.dto';
import { Response } from 'express';
import { BulkUploadEntityType } from 'src/constants/enums/system.enums';
import { PermissionKey } from 'src/constants/enums/permission.enums';
import { CreateUserDto } from '../dto/create-user.dto';
import { MinimalUserDto } from '../dto/minimal-user.dto';
import { UpdateUserDto } from '../dto/update-user.dto';
import { UserBulkUploadRowDto } from '../dto/user-bulk-upload.dto';
import { UserListDto } from '../dto/user-list.dto';
import { userPreprocessor } from '../excel-prepocessor/user-excel-preprocessor.util';
import { UserBulkUploadService } from '../services/user-bulk-upload.service';
import { UserUtilsService } from '../services/users-utils.service';
import { UserService } from '../services/users.service';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { RbacGuard } from 'src/api/rbac/guards/rbac.guard';
import { Permissions } from 'src/api/rbac/decorators/permissions.decorator';

@Controller({ path: 'users' })
@UseGuards(TenantAuthGuard, JwtAuthenticationGuard)
export class UserController {
  constructor(
    private readonly userService: UserService,
    private readonly userBulkUploadService: UserBulkUploadService,
    private readonly userUtilsService: UserUtilsService,
  ) {}

  @Permissions(PermissionKey.TEAMS_USERS_WRITE)
  @Get('bulk-upload-template')
  async downloadBulkUploadTemplate(
    @Res() res: Response,
    @TenantConnection() tenantConnection: DataSource,
  ) {
    const buffer =
      await this.userBulkUploadService.generateUserTemplate(tenantConnection);

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename=bulk-upload-template.xlsx',
    );

    return res.send(buffer);
  }

  @Permissions(PermissionKey.TEAMS_USERS_WRITE)
  @Post('bulk-upload')
  @UseInterceptors(FileInterceptor('file'))
  async bulkUploadUser(
    @TenantConnection() tenantConnection: DataSource,
    @UploadedFile(
      new ExcelRowsPipe(UserBulkUploadRowDto, {
        masterName: BulkUploadEntityType.USER,
        preprocessor: userPreprocessor,
      }),
    )
    validated: ValidatedExcelResultDto<UserBulkUploadRowDto>,
    @User() user: MinimalUserDto,
  ) {
    return await this.userBulkUploadService.bulkUploadUser(
      tenantConnection,
      validated.validRows,
      validated.invalidRows,
      user,
    );
  }

  @Permissions(PermissionKey.TEAMS_USERS_WRITE)
  @Post()
  async create(
    @TenantConnection() tenantConnection: DataSource,
    @TenantSchema() tenantSchema: string,
    @Body() user: CreateUserDto,
    @User() userContext: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.userService.create(
      tenantConnection,
      tenantSchema,
      user,
      userContext,
    );
  }

  @Permissions(PermissionKey.TEAMS_USERS_READ)
  @Get()
  async getAll(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<UserListDto>> {
    return await this.userService.getAll(tenantConnection, queryParam);
  }

  @Permissions(PermissionKey.TEAMS_USERS_READ)
  @Get(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async getById(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.userService.getById(tenantConnection, id);
  }

  @Permissions(PermissionKey.TEAMS_USERS_WRITE)
  @Put(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async update(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
    @Body() user: UpdateUserDto,
    @User() userContext: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return this.userService.update(tenantConnection, id, user, userContext);
  }

  @Permissions(PermissionKey.TEAMS_USERS_WRITE)
  @Patch('toggle-status')
  async toggleStatus(
    @TenantConnection() tenantConnection: DataSource,
    @Body() ids: StatusDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.userService.toggleStatus(tenantConnection, ids, user);
  }

  @Permissions(PermissionKey.TEAMS_USERS_DELETE)
  @Delete(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async softDelete(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.userService.softDelete(tenantConnection, id);
  }

  @Get('dropdown/list')
  async getDropdown(
    @TenantConnection() tenantConnection: DataSource,
  ): Promise<CommonResponseDto> {
    return await this.userUtilsService.getDropdown(tenantConnection);
  }

  @Get('dropdown/group/:id')
  async getUsersDropdownByGroup(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) groupId: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.userUtilsService.getUsersDropdownByGroup(
      tenantConnection,
      groupId,
    );
  }
}
