import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { User } from 'src/utils/decorators/user.decorator';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { DataSource } from 'typeorm';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { UserEntityMappingService } from './user-entity-mapping.service';
import { CreateUserEntityMappingDto } from './dto/create-user-entity-mapping.dto';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { UserEntityMappingList } from './dto/user-entity-mapping-list.dto';
import { Uuid } from 'src/common/types/common.type';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { UserEntityMappingFilterDto } from './dto/user-entity-mapping-filter.dto';

@ApiTags('user-entity-mapping')
@Controller({ path: 'user-entity-mapping' })
@UseGuards(TenantAuthGuard, JwtAuthenticationGuard)
export class UserEntityMappingController {
  constructor(
    private readonly userEntityMappingService: UserEntityMappingService,
  ) {}

  @Post()
  @ApiParam({ name: 'id', type: 'String' })
  async create(
    @TenantConnection() tenantConnection: DataSource,
    @Body() create: CreateUserEntityMappingDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.userEntityMappingService.create(
      tenantConnection,
      create,
      user,
    );
  }

  @ApiResponse({ type: UserEntityMappingList })
  @Get('/:id')
  async getAllUserEntityMapping(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id') userId: Uuid,
    @Query() queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<UserEntityMappingList>> {
    return await this.userEntityMappingService.getAllUserEntityMapping(
      tenantConnection,
      userId,
      queryParam,
    );
  }

  @Delete(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async softDelete(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return this.userEntityMappingService.deleteUserEntityMapping(
      tenantConnection,
      id,
    );
  }

  @ApiResponse({ type: MinimalUserDto })
  @Post('/mapped-users')
  async getFilteredEntityMappedUsers(
    @TenantConnection() tenantConnection: DataSource,
    @Body() filterData: UserEntityMappingFilterDto[],
  ): Promise<CommonResponseDto> {
    return await this.userEntityMappingService.filterUsersByEntityMappings(
      tenantConnection,
      filterData,
    );
  }
}
