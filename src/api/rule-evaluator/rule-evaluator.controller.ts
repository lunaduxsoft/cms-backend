import { Controller, Get, UseGuards } from '@nestjs/common';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { TenantAuthGuard } from '../multi-tenancy/guards/tenant.guard';
import { RuleEvaluatorService } from './services/rule-evaluator.service';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';

@UseGuards(JwtAuthenticationGuard)
@UseGuards(TenantAuthGuard)
@Controller('rules/operators')
export class RulesEvaluatorController {
  constructor(private readonly ruleEvaluatorService: RuleEvaluatorService) {}

  @Get()
  getRulesOperator(): CommonResponseDto {
    return this.ruleEvaluatorService.getRuleOperator();
  }
}
