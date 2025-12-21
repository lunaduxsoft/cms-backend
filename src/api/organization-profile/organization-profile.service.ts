import {
  HttpException,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OrganizationProfileDto } from './dto/organization-profile.dto';
import { UpdateOrganizationProfileDto } from './dto/update-organization-profile.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { DataSource, EntityManager } from 'typeorm';
import { plainToInstance } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { StorageProvider } from '../storage-provider/interface/storage-provider.interface';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { ClientEntity } from '../client-setup/entities/client.entity';

@Injectable()
export class OrganizationProfileService {
  private readonly logger = new Logger(OrganizationProfileService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    @Inject('STORAGE_PROVIDER')
    private readonly storageProvider: StorageProvider,
    private readonly configService: ConfigService,
  ) {}

  async get(tenantConnection: DataSource): Promise<CommonResponseDto> {
    try {
      const organizationProfileRepository =
        this.repositoryProvider.getRepository(tenantConnection, ClientEntity);

      const organizationProfile = await organizationProfileRepository
        .createQueryBuilder('client')
        .select([
          'client.id',
          'client.name',
          'client.domain_name',
          'client.logo_key',
        ])
        .getOne();

      let logoUrl: string | undefined = undefined;
      if (organizationProfile.logo_key) {
        logoUrl = await this.storageProvider.getPresignedDownloadUrl(
          organizationProfile.logo_key,
        );
      }

      return {
        data: plainToInstance(
          OrganizationProfileDto,
          {
            ...organizationProfile,
            logo_url: logoUrl,
          },
          {
            excludeExtraneousValues: true,
          },
        ),
      };
    } catch (error) {
      this.logger.error(`Error fetching Organization Profile`, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to retrieve Organization Profile',
          );
    }
  }

  async update(
    tenantConnection: DataSource,
    updateDto: UpdateOrganizationProfileDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const organizationProfileRepository =
        this.repositoryProvider.getRepository(tenantConnection, ClientEntity);

      const organizationProfile = await organizationProfileRepository
        .createQueryBuilder('client')
        .select(['client.id', 'client.name', 'client.domain_name'])
        .getOne();

      await organizationProfileRepository.update(organizationProfile.id, {
        updated: { id: user.id },
        ...updateDto,
      });

      return {
        message: 'Organization Profile Updated Successfully',
      };
    } catch (error) {
      this.logger.error(`Error updating Organization Profile`, error);
      throw error instanceof NotFoundException
        ? error
        : new InternalServerErrorException(
            'Failed to update Organization Profile',
          );
    }
  }

  async uploadLogo(
    tenantConnection: DataSource,
    file: Express.Multer.File,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const organizationProfileRepository =
        queryRunner.manager.getRepository(ClientEntity);

      const organizationProfile = await organizationProfileRepository
        .createQueryBuilder('client')
        .select([
          'client.id',
          'client.name',
          'client.domain_name',
          'client.logo_key',
        ])
        .getOne();

      if (organizationProfile.logo_key) {
        await this.storageProvider.deleteFile(organizationProfile.logo_key);
      }

      const { uploadedLogo } = await this.uploadLogoHelper(
        queryRunner.manager,
        file,
        organizationProfile.id,
      );
      await queryRunner.commitTransaction();
      return {
        message: 'Logo uploaded successfully',
        data: {
          key: uploadedLogo,
        },
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError('Error uploading Logo : ', this.logger, error);
      throw new InternalServerErrorException('Failed to upload Logo');
    } finally {
      await queryRunner.release();
    }
  }

  private async uploadLogoHelper(
    queryRunnerManager: EntityManager,
    logo: Express.Multer.File,
    organizationProfileId: string,
  ): Promise<{ uploadedLogo: any }> {
    let uploadedKey: string = '';
    try {
      const folderPath = 'client/logo';
      const key = `${folderPath}/${logo.originalname}`;

      await this.storageProvider.uploadFile(
        key,
        logo.buffer,
        logo.size,
        logo.mimetype,
      );

      await queryRunnerManager.update(ClientEntity, organizationProfileId, {
        logo_key: key,
      });

      uploadedKey = key;

      return { uploadedLogo: uploadedKey };
    } catch (error) {
      logError(`Failed to upload Logo`, this.logger, error);
      try {
        await this.cleanupUploadedFile(uploadedKey);
      } catch (cleanupError) {
        logError('Cleanup failed after rollback', this.logger, cleanupError);
      }
      throw new InternalServerErrorException('Failed to upload Logo');
    }
  }

  private async cleanupUploadedFile(key: string): Promise<void> {
    if (!key) return;

    try {
      await this.storageProvider.deleteFile(key);
    } catch (cleanupError) {
      this.logger.warn(`Failed to delete orphaned file: ${key}`, cleanupError);
    }
  }

  async deleteLogo(tenantConnection: DataSource): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const organizationProfileRepository =
        queryRunner.manager.getRepository(ClientEntity);

      const organizationProfile = await organizationProfileRepository
        .createQueryBuilder('client')
        .select([
          'client.id',
          'client.name',
          'client.domain_name',
          'client.logo_key',
        ])
        .getOne();

      if (organizationProfile.logo_key) {
        await this.storageProvider.deleteFile(organizationProfile.logo_key);
      }

      await organizationProfileRepository.update(organizationProfile.id, {
        logo_key: null,
      });

      await queryRunner.commitTransaction();

      return {
        message: 'Logo deleted successfully',
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError('Error deleting Logo : ', this.logger, error);
      throw new InternalServerErrorException('Failed to delete Logo');
    } finally {
      await queryRunner.release();
    }
  }
}
