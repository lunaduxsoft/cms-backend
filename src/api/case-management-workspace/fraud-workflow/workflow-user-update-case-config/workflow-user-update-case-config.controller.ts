import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiProperty, ApiTags } from '@nestjs/swagger';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { User } from 'src/utils/decorators/user.decorator';
import { DataSource } from 'typeorm';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { Uuid } from 'src/common/types/common.type';
import { Permissions } from 'src/api/rbac/decorators/permissions.decorator';
import { PermissionKey } from 'src/constants/enums/permission.enums';
import { RbacGuard } from 'src/api/rbac/guards/rbac.guard';
import { WorkflowUserUpdateCaseConfigService } from './services/workflow-user-update-case-config.service';
import { ManageUserUpdateCaseConfigDto } from './dto/manage-user-update-case-config.dto';
import { UserUpdateCaseConfigDto } from './dto/user-update-case-config.dto';

@ApiTags('workflows/set-case-update-config')
@Controller({ path: 'workflows/set-case-update-config' })
@UseGuards(JwtAuthenticationGuard, TenantAuthGuard, RbacGuard)
export class WorkflowUserUpdateCaseConfigController {
  constructor(
    private readonly userUpdateCaseConfigService: WorkflowUserUpdateCaseConfigService,
  ) {}

  @Permissions(PermissionKey.AUTOMATION_FRAUD_WORKFLOW_WRITE)
  @Post()
  async create(
    @TenantConnection() tenantConnection: DataSource,
    @Body() manageUserCaseUpdateConfig: ManageUserUpdateCaseConfigDto,
    @User() user: MinimalUserDto,
  ) {
    return await this.userUpdateCaseConfigService.manageWorkflowUserUpdateCaseConfig(
      tenantConnection,
      manageUserCaseUpdateConfig,
      user,
    );
  }

  @ApiProperty({ type: UserUpdateCaseConfigDto })
  @Permissions(PermissionKey.AUTOMATION_FRAUD_WORKFLOW_READ)
  @Get(':id')
  async getUserLevelTat(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) workflowGroupId: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.userUpdateCaseConfigService.getUserLevelCaseUpdateConfig(
      tenantConnection,
      workflowGroupId,
    );
  }
}
