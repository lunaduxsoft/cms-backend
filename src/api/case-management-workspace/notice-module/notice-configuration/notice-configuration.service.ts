import {
  Injectable,
  NotFoundException,
  Logger,
  InternalServerErrorException,
  HttpException,
  ConflictException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { plainToInstance } from 'class-transformer';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { NoticeConfigurationEntity } from './entities/notice-configuration.entity';
import { CreateNoticeConfigurationDto } from './dto/create-notice-configuration.dto';
import { UpdateNoticeConfigurationDto } from './dto/update-notice-configuration.dto';
import { NoticeConfigurationDto } from './dto/notice-configuration.dto';

@Injectable()
export class NoticeConfigurationService {
  private readonly logger = new Logger(NoticeConfigurationService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async create(
    tenantConnection: DataSource,
    createData: CreateNoticeConfigurationDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const noticeConfigurationRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          NoticeConfigurationEntity,
        );

      await noticeConfigurationRepository.insert({
        ...createData,
        created: { id: user.id },
      });

      return {
        message: 'Notice Configuration set successfully.',
      };
    } catch (error) {
      this.logger.error('Error setting Notice Configuration', error);
      if (error.code === '23505') {
        throw new ConflictException(
          'Notice Configuration can be set only once.',
        );
      }
      throw new InternalServerErrorException(
        'Failed to set Notice Configuration.',
      );
    }
  }

  async getNoticeConfiguration(
    tenantConnection: DataSource,
  ): Promise<CommonResponseDto> {
    try {
      const noticeConfigurationRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          NoticeConfigurationEntity,
        );
      const configurationExists = await noticeConfigurationRepository
        .createQueryBuilder('noticeConfiguration')
        .leftJoinAndSelect('noticeConfiguration.form_type', 'form_type')
        .leftJoinAndSelect('noticeConfiguration.form', 'form')
        .leftJoinAndSelect('noticeConfiguration.created', 'created')
        .leftJoinAndSelect('noticeConfiguration.updated', 'updated')
        .select([
          'noticeConfiguration',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
        ])
        .where('noticeConfiguration.id = true')
        .getOne();

      if (!configurationExists) {
        throw new UnprocessableEntityException('Notice Configuration not set');
      }
      return {
        data: plainToInstance(NoticeConfigurationDto, configurationExists, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      this.logger.error(`Error Fetching Notice Configuration `, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to retreive Notice Configuration',
          );
    }
  }

  async update(
    tenantConnection: DataSource,
    updateData: UpdateNoticeConfigurationDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const noticeConfigurationRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          NoticeConfigurationEntity,
        );
      const result = await noticeConfigurationRepository.update(
        { id: true },
        {
          ...updateData,
          updated: { id: user.id },
        },
      );
      if (result.affected === 0) {
        throw new NotFoundException('Notice Configuration does not exist');
      }
      return {
        message: 'Notice Configuration updated successfully',
      };
    } catch (error) {
      this.logger.error(`Error Updating Notice Configuration`, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to update Notice Configuration',
          );
    }
  }
}
