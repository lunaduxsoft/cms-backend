import {
  Controller,
  UseGuards,
  Post,
  UseInterceptors,
  Body,
  UploadedFiles,
  Query,
  Get,
  Put,
  Param,
  ParseUUIDPipe,
  Delete,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiResponse, ApiTags } from '@nestjs/swagger';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { User } from 'src/utils/decorators/user.decorator';
import { DataSource } from 'typeorm';
import { JwtAuthenticationGuard } from '../auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from '../multi-tenancy/guards/tenant.guard';
import { TrainingModuleService } from './services/training-module.service';
import { TrainingDocumentService } from './services/training-document.service';
import { CreateTrainingDto } from './dto/create-training.dto';
import { TrainingListDto } from './dto/training-list.dto';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { UpdateTrainingDto } from './dto/update-training.dto';
import { Uuid } from 'src/common/types/common.type';
import { MinimalUserDto } from '../teams/users/dto/minimal-user.dto';

@ApiTags('training')
@Controller('training')
@UseGuards(JwtAuthenticationGuard, TenantAuthGuard)
export class TrainingController {
  constructor(
    private readonly trainingService: TrainingModuleService,
    private readonly trainingDocumentService: TrainingDocumentService,
  ) {}

  //   @Permissions(PermissionKey.CASE_MANAGEMENT_FRAUD_CREATE_QUICK_ADD)
  @Post()
  @UseInterceptors(FilesInterceptor('attachments'))
  async createTraining(
    @TenantConnection() tenantConnection: DataSource,
    @Body() createTraining: CreateTrainingDto,
    @UploadedFiles() attachments: Express.Multer.File[],
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.trainingService.createTraining(
      tenantConnection,
      createTraining,
      attachments,
      user,
    );
  }

  @ApiResponse({ type: TrainingListDto })
  @Get()
  async getAllTrainings(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<TrainingListDto>> {
    return await this.trainingService.getAllTrainings(
      tenantConnection,
      queryParam,
    );
  }

  @Put('update/:trainingId')
  async updateRequestStatus(
    @TenantConnection() tenantConnection: DataSource,
    @Param('trainingId', ParseUUIDPipe) trainingId: Uuid,

    @Body() updateData: UpdateTrainingDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.trainingService.updateTraining(
      tenantConnection,
      trainingId,
      updateData,
      user,
    );
  }

  @Delete('delete-document/:trainingDocumentId')
  async deleteDocument(
    @TenantConnection() tenantConnection: DataSource,
    @Param('trainingDocumentId', ParseUUIDPipe) trainingDocumentId: Uuid,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.trainingDocumentService.deleteTrainingDocument(
      tenantConnection,
      trainingDocumentId,
      user,
    );
  }
}
