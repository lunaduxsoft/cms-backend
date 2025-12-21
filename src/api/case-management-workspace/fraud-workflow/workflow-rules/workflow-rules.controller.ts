import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { User } from 'src/utils/decorators/user.decorator';
import { DataSource } from 'typeorm';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { WorkflowRulesService } from './workflow-rules.service';
import { ManageWorkflowRulesDto } from './dto/manage-workflow-rules.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';

@ApiTags('workflow/rules')
@Controller({ path: 'workflow/rules' })
@UseGuards(JwtAuthenticationGuard, TenantAuthGuard)
export class WorkflowRulesController {
  constructor(private readonly workflowRuleService: WorkflowRulesService) {}

  @Post()
  async manageWorkflowRules(
    @TenantConnection() tenantConnection: DataSource,
    @Body() workflowRules: ManageWorkflowRulesDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.workflowRuleService.manageWorkflowRules(
      tenantConnection,
      workflowRules,
      user,
    );
  }
}
