import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { plainToInstance } from 'class-transformer';
import { InviteUserService } from 'src/api/auth-user-invite/invite-user.service';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { DataSource, EntityManager } from 'typeorm';
import { ChangePasswordDto } from '../dto/change-password.dto';
import { MinimalUserDto } from '../dto/minimal-user.dto';
import { UserDto } from '../dto/user.dto';
import { UserEntity } from '../entities/user.entity';
import * as crypto from 'crypto';
import * as bcrypt from 'bcrypt';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { Uuid } from 'src/common/types/common.type';
import { UserInviteStatus } from 'src/constants/enums/system.enums';

@Injectable()
export class UserUtilsService {
  private readonly logger = new Logger(UserUtilsService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    private readonly configService: ConfigService,
  ) {}

  async updatePassword(
    queryRunnerManager: EntityManager,
    userId: Uuid,
    newPassword: string,
  ) {
    try {
      const userRepository = queryRunnerManager.getRepository(UserEntity);
      const hashedPassword = await bcrypt.hash(newPassword, 10);

      const result = await userRepository.update(
        { id: userId },
        {
          password: hashedPassword,
          invite_status: UserInviteStatus.SIGNED_UP,
        },
      );

      if (result.affected === 0) {
        throw new NotFoundException('User does not exists');
      }
    } catch (error) {
      logError(`Error finding User with Id ${userId}`, this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('User does not exists');
    }
  }

  async getDropdown(tenantConnection: DataSource): Promise<CommonResponseDto> {
    try {
      const userRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        UserEntity,
      );

      const query = await userRepository
        .createQueryBuilder('user')
        .leftJoinAndMapMany('user.groups', 'user.groups', 'group')
        .select([
          'user.id',
          'user.email_id',
          'user.first_name',
          'user.middle_name',
          'user.last_name',
          'user.designation',
          'user.is_active',
          'group.name',
        ])
        .where('user.is_active = true')
        .getMany();

      return {
        data: plainToInstance(MinimalObjectDto, query),
      };
    } catch (error) {
      this.logger.error('Error fetching records', error);
      throw new InternalServerErrorException('Failed to retrieve records');
    }
  }

  async getUsersDropdownByGroup(
    tenantConnection: DataSource,
    groupId: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const userRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        UserEntity,
      );

      const query = await userRepository
        .createQueryBuilder('user')
        .leftJoinAndSelect('user.groups', 'userGroup')
        .select([
          'user.id',
          'user.email_id',
          'user.first_name',
          'user.middle_name',
          'user.last_name',
          'user.is_active',
          'userGroup.id',
        ])
        .where('userGroup.id = :id', { id: groupId })
        .andWhere('user.is_active = true')
        .getMany();

      return {
        data: plainToInstance(MinimalObjectDto, query),
      };
    } catch (error) {
      logError('Error fetching records', this.logger, error);
      throw new InternalServerErrorException('Failed to retrieve records');
    }
  }

  async changePassword(
    tenantConnection: DataSource,
    changePassword: ChangePasswordDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const loginPrivateKey = this.configService.get<string>(
        'app.loginPrivateKey',
      );

      const passBuffer = Buffer.from(changePassword.newPassword, 'base64');
      if (passBuffer.length > 1024) {
        throw new BadRequestException('Password payload too large');
      }

      const plainPassword = crypto
        .privateDecrypt(
          {
            key: loginPrivateKey,
            padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
            oaepHash: 'sha256',
          },
          passBuffer,
        )
        .toString('utf-8');

      await this.updatePassword(queryRunner.manager, user.id, plainPassword);

      await queryRunner.commitTransaction();

      return {
        message: 'Password changed successfully',
      };
    } catch (error) {
      logError(`Error changing password`, this.logger, error);
      await queryRunner.rollbackTransaction();
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to change password');
    } finally {
      await queryRunner.release();
    }
  }

  async getMyProfile(
    tenantConnection: DataSource,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const userRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        UserEntity,
      );
      const userExists = await userRepository
        .createQueryBuilder('user')
        .leftJoinAndSelect('user.reporting_manager', 'reporting_manager')
        .leftJoinAndSelect('user.groups', 'group')
        .leftJoinAndSelect('user.roles', 'role')
        .select([
          'user',
          'reporting_manager.id',
          'reporting_manager.first_name',
          'reporting_manager.middle_name',
          'reporting_manager.last_name',
          'group.id',
          'group.name',
          'role.id',
          'role.name',
        ])
        .where('user.id = :id', { id: user.id })
        .getOne();

      if (!userExists) {
        throw new NotFoundException('User does not exist');
      }
      return {
        data: plainToInstance(UserDto, userExists, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      logError(`Error fetching my profile`, this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to retrieve my profile');
    }
  }
}
