import {
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { ForgotPasswordDto } from './dto/forget-password.dto';
import { DataSource, EntityManager, MoreThan } from 'typeorm';
import { generateToken } from 'src/utils/helper-functions/generate-token.util';
import { ResetPasswordTokenEntity } from './entities/reset-password.entity';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { Uuid } from 'src/common/types/common.type';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { getConfig } from 'src/infra/config/app.config';
import { ConfigService } from '@nestjs/config';
import { UserInviteStatus } from 'src/constants/enums/system.enums';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import * as crypto from 'crypto';
import { UserEntity } from '../teams/users/entities/user.entity';
import { MailService } from 'src/infra/mail/services/mail.service';
import { inviteUserEmailTemplate } from 'src/templates/invite-user-email';
import { UserUtilsService } from '../teams/users/services/users-utils.service';

@Injectable()
export class ResetPasswordService {
  private readonly logger = new Logger(ResetPasswordService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    private readonly mailService: MailService,
    private readonly userUtilsService: UserUtilsService,
    private readonly configService: ConfigService,
  ) {}

  async storeTokenAndSendMail(
    tenantConnection: DataSource,
    tenantSchema: string,
    forgetPassword: ForgotPasswordDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const { plainToken } = await this.storeToken(
        queryRunner.manager,
        forgetPassword.email,
      );
      await this.sendResetPasswordMail(
        tenantSchema,
        tenantConnection,
        forgetPassword.email,
        plainToken,
      );
      await queryRunner.commitTransaction();
      return { message: 'Reset Password link sent successfully' };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError(
        `Error in reset process for ${forgetPassword.email}`,
        this.logger,
        error,
      );
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  private async storeToken(
    queryRunnerManager: EntityManager,
    emailId: string,
  ): Promise<{
    plainToken: string;
    userId: Uuid;
  }> {
    try {
      const userRepository = queryRunnerManager.getRepository(UserEntity);

      const userExists = await userRepository.findOne({
        where: {
          email_id: emailId,
          is_active: true,
          invite_status: UserInviteStatus.SIGNED_UP,
        },
        select: ['id', 'email_id', 'is_active', 'invite_status'],
      });

      if (!userExists) {
        throw new ConflictException('Invalid Credentials');
      }

      const resetPasswordRepository = queryRunnerManager.getRepository(
        ResetPasswordTokenEntity,
      );

      const { plainToken, hashedToken, expiresAt } = await generateToken(
        this.configService,
      );

      await resetPasswordRepository.insert({
        user: { id: userExists.id },
        token_hash: hashedToken,
        expires_at: expiresAt,
      });

      return { plainToken, userId: userExists.id };
    } catch (error) {
      logError('Error storing reset password token', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to send reset password email',
          );
    }
  }

  private async sendResetPasswordMail(
    tenantSchema: string,
    tenantConnection: DataSource,
    emailId: string,
    plainToken: string,
  ) {
    try {
      const baseDomain = getConfig().domain;
      const resetLink = `https://${tenantSchema}.${baseDomain}/authentication/reset-password?token=${plainToken}`;

      const emailContent = inviteUserEmailTemplate(resetLink);

      await this.mailService.sendMail(
        emailId,
        'Reset Password!',
        `Click the link to reset: ${resetLink}`,
        tenantConnection,
      );
    } catch (emailError) {
      logError('Email Sending Failed', this.logger, emailError);
      throw new InternalServerErrorException(
        'Failed to send email to reset password',
      );
    }
  }

  async validateResetPasswordLink(
    tenantConnection: DataSource,
    token: string,
  ): Promise<CommonResponseDto> {
    try {
      const resetPasswordRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        ResetPasswordTokenEntity,
      );
      const hashedToken = crypto
        .createHmac(
          'sha256',
          this.configService.get<string>('app.inviteSecret'),
        )
        .update(token)
        .digest('hex');

      const resetExists = await resetPasswordRepository.findOne({
        where: {
          token_hash: hashedToken,
          isUsed: false,
          used_at: null,
          expires_at: MoreThan(new Date()),
        },
        select: ['id', 'token_hash', 'isUsed', 'expires_at'],
      });

      if (!resetExists) {
        throw new ConflictException('Invalid or expired reset link.');
      }

      return {
        data: resetExists.id,
      };
    } catch (error) {
      this.logger.error(`Error validating invite: ${error.message}`, error);
      if (error instanceof ConflictException) {
        throw error;
      }
      throw new InternalServerErrorException(
        'Failed to validate reset request. Please try again.',
      );
    }
  }

  async handleResetPassword(
    tenantConnection: DataSource,
    resetId: Uuid,
    resetPassword: ResetPasswordDto,
  ) {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    const resetPasswordRepository = queryRunner.manager.getRepository(
      ResetPasswordTokenEntity,
    );
    try {
      const record = await resetPasswordRepository
        .createQueryBuilder('resetPassword')
        .leftJoinAndSelect('resetPassword.user', 'user')
        .select(['resetPassword.id', 'user.id'])
        .where('resetPassword.id = :id', { id: resetId })
        .getOne();

      await this.userUtilsService.updatePassword(
        queryRunner.manager,
        record.user.id,
        resetPassword.newPassword,
      );

      await resetPasswordRepository.update(
        { id: resetId },
        { isUsed: true, used_at: new Date() },
      );
      await queryRunner.commitTransaction();

      return {
        message: 'New Password set successfully',
      };
    } catch (error) {
      logError(`Error re-setting password:`, this.logger, error);
      await queryRunner.rollbackTransaction();
      throw new InternalServerErrorException(
        'Failed to reset password. Please try again.',
      );
    } finally {
      await queryRunner.release();
    }
  }
}
