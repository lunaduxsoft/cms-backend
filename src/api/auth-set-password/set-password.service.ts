import {
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { DataSource, MoreThan } from 'typeorm';
import { InviteUserEntity } from '../auth-user-invite/entites/invite-user.entity';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { Uuid } from 'src/common/types/common.type';
import { SetPasswordDto } from './dto/set-password.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { UserUtilsService } from '../teams/users/services/users-utils.service';

@Injectable()
export class SetPasswordService {
  private readonly logger = new Logger(SetPasswordService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    private readonly userUtilsService: UserUtilsService,
    private readonly configService: ConfigService,
  ) {}
  async validateInvite(
    tenantConnection: DataSource,
    token: string,
  ): Promise<CommonResponseDto> {
    try {
      const inviteUserRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        InviteUserEntity,
      );
      const hashedToken = crypto
        .createHmac(
          'sha256',
          this.configService.get<string>('app.inviteSecret'),
        )
        .update(token)
        .digest('hex');

      const inviteExists = await inviteUserRepository.findOne({
        where: {
          invite_token: hashedToken,
          isAccepted: false,
          accepted_at: null,
          expires_at: MoreThan(new Date()),
        },
        select: ['id', 'email', 'invite_token', 'isAccepted', 'expires_at'],
      });

      if (!inviteExists) {
        throw new ConflictException('Invalid or expired invite link.');
      }

      return {
        data: inviteExists.id,
      };
    } catch (error) {
      logError(`Error validating invite`, this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to validate invite. Please try again.',
          );
    }
  }

  async handleSetPassword(
    tenantConnection: DataSource,
    inviteID: Uuid,
    newPassword: SetPasswordDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    const inviteUserRepository =
      queryRunner.manager.getRepository(InviteUserEntity);
    try {
      const record = await inviteUserRepository
        .createQueryBuilder('inviteUser')
        .leftJoinAndSelect('inviteUser.user', 'user')
        .select(['inviteUser.id', 'user.id'])
        .where('inviteUser.id = :id', { id: inviteID })
        .getOne();

      await this.userUtilsService.updatePassword(
        queryRunner.manager,
        record.user.id,
        newPassword.password,
      );

      await inviteUserRepository.update(
        { id: inviteID },
        { isAccepted: true, accepted_at: new Date() },
      );

      await queryRunner.commitTransaction();

      return {
        message: 'Password set successfully',
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      this.logger.error(`Error setting password: ${error.message}`, error);
      throw new InternalServerErrorException(
        'Failed to set password. Please try again later.',
      );
    } finally {
      await queryRunner.release();
    }
  }
}
