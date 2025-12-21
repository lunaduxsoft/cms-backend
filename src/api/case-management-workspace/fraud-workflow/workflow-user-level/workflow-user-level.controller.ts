import {
  Body,
  Controller,
  Delete,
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
import { WorkflowUserLevelService } from './services/workflow-user-level.service';
import { ManageWorkflowUserLevelsDto } from './dto/manage-workflow-user-level.dto';
import { validateUserLevels } from './validators/validate-user-levels.validator';
import { Uuid } from 'src/common/types/common.type';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { Permissions } from 'src/api/rbac/decorators/permissions.decorator';
import { PermissionKey } from 'src/constants/enums/permission.enums';
import { WorkflowUserLevelDto } from './dto/workflow-user-level.dto';
import { UserLevelCta } from 'src/constants/enums/case-management/fraud-workflow.enums';
import { RbacGuard } from 'src/api/rbac/guards/rbac.guard';

@ApiTags('workflows/user-level')
@Controller({ path: 'workflows/user-level' })
@UseGuards(JwtAuthenticationGuard, TenantAuthGuard, RbacGuard)
export class WorkflowUserLevelController {
  constructor(private readonly workflowUserService: WorkflowUserLevelService) {}

  @Permissions(PermissionKey.AUTOMATION_FRAUD_WORKFLOW_WRITE)
  @Post()
  async manageWorkflowUsers(
    @TenantConnection() tenantConnection: DataSource,
    @Body() manageUserLevels: ManageWorkflowUserLevelsDto,
    @User() user: MinimalUserDto,
  ) {
    const { user_levels, ...restUserLevelData } = manageUserLevels;
    const validatedUserLevels = await validateUserLevels(user_levels);

    return await this.workflowUserService.manageUserLevels(
      tenantConnection,
      {
        ...restUserLevelData,
        user_levels: validatedUserLevels,
      },
      user,
    );
  }

  @ApiProperty({ type: WorkflowUserLevelDto })
  @Permissions(PermissionKey.AUTOMATION_FRAUD_WORKFLOW_READ)
  @Get('group/:id')
  async getUserLevels(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) workflowGroupId: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.workflowUserService.getUserLevels(
      tenantConnection,
      workflowGroupId,
    );
  }

  @Permissions(PermissionKey.AUTOMATION_FRAUD_WORKFLOW_DELETE)
  @Delete(':id')
  async delete(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return this.workflowUserService.deleteUserLevel(tenantConnection, id);
  }

  @ApiProperty({ type: WorkflowUserLevelDto })
  @Permissions(PermissionKey.AUTOMATION_FRAUD_WORKFLOW_READ)
  @Get('count/:id')
  async getUserLevelCount(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) workflowGroupId: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.workflowUserService.getUserLevelCount(
      tenantConnection,
      workflowGroupId,
    );
  }

  @Get('get-user-cta')
  async getUserLevelCtas(): Promise<CommonResponseDto> {
    return await this.workflowUserService.getUserCta();
  }

  @Get('get-user-level-roles')
  async getUserLevelRoles(): Promise<CommonResponseDto> {
    return await this.workflowUserService.getUserLevelRoles();
  }
}
