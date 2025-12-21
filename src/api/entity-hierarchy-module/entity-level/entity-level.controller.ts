import { Body, Controller, Delete, Get, Post, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { User } from 'src/utils/decorators/user.decorator';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { DataSource } from 'typeorm';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { EntityLevelService } from './entity-level.service';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { UpdateEntityLevelDto } from './dto/update-entity-level.dto';
import { CreateEntityLevelDto } from './dto/create-entity-level.dto';
import { validateEntityLevels } from './validators/validate-entity-level.validator';

@ApiTags('entity-level')
@Controller({ path: 'entity-level' })
@UseGuards(JwtAuthenticationGuard)
@UseGuards(TenantAuthGuard)
export class EntityLevelController {
  constructor(private readonly entityLevelService: EntityLevelService) {}

  @Post()
  async create(
    @TenantConnection() tenantConnection: DataSource,
    @Body() manageEntityLevel: (CreateEntityLevelDto | UpdateEntityLevelDto)[],
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const validatedEntityLevels = await validateEntityLevels(manageEntityLevel);

    return await this.entityLevelService.create(
      tenantConnection,
      validatedEntityLevels,
      user,
    );
  }

  @Get()
  async getAll(
    @TenantConnection() tenantConnection: DataSource,
  ): Promise<CommonResponseDto> {
    return await this.entityLevelService.getAll(tenantConnection);
  }
}
