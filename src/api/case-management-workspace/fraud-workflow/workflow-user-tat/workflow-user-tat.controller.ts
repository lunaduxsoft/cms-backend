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
import { WorkflowUserLevelTatService } from './workflow-user-tat.service';
import { validateUserLevelTat } from './validators/validate-user-tat.validator';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { Uuid } from 'src/common/types/common.type';
import { ManageWorkflowUserTatDto } from './dto/manage-workflow-user-tat.dto';
import { Permissions } from 'src/api/rbac/decorators/permissions.decorator';
import { PermissionKey } from 'src/constants/enums/permission.enums';
import { WorkflowUserTatDto } from './dto/workflow-user-tat.dto';
import { RbacGuard } from 'src/api/rbac/guards/rbac.guard';

@ApiTags('workflows/set-tat')
@Controller({ path: 'workflows/set-tat' })
@UseGuards(JwtAuthenticationGuard, TenantAuthGuard, RbacGuard)
export class WorkflowUserLevelTatController {
  constructor(private readonly userTatService: WorkflowUserLevelTatService) {}

  @Permissions(PermissionKey.AUTOMATION_FRAUD_WORKFLOW_WRITE)
  @Post()
  async create(
    @TenantConnection() tenantConnection: DataSource,
    @Body() manageUserLevelTat: ManageWorkflowUserTatDto,
    @User() user: MinimalUserDto,
  ) {
    const { user_level_tat, ...restUserTatData } = manageUserLevelTat;

    const validatedUserTat = await validateUserLevelTat(
      manageUserLevelTat.user_level_tat,
    );

    return await this.userTatService.manageWorkFlowUserTat(
      tenantConnection,
      {
        ...restUserTatData,
        user_level_tat: validatedUserTat,
      },
      user,
    );
  }

  @ApiProperty({ type: WorkflowUserTatDto })
  @Permissions(PermissionKey.AUTOMATION_FRAUD_WORKFLOW_READ)
  @Get(':id')
  async getUserLevelTat(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) workflowGroupId: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.userTatService.getUserLevelTat(
      tenantConnection,
      workflowGroupId,
    );
  }
}
