import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { InviteUserEntity } from './entites/invite-user.entity';
import {
  EmailTemplateType,
  UserInviteStatus,
} from 'src/constants/enums/system.enums';
import { Uuid } from 'src/common/types/common.type';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { generateToken } from 'src/utils/helper-functions/generate-token.util';
import { getConfig } from 'src/infra/config/app.config';
import { ConfigService } from '@nestjs/config';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { UserEntity } from '../teams/users/entities/user.entity';
import { EmailTemplateProcessorService } from '../email-template/services/email-template-processor.service';
import { PlaceholderContextDto } from '../email-template/dto/placeholder/placeholder-context.dto';

@Injectable()
export class InviteUserService {
  private readonly logger = new Logger(InviteUserService.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly emailTemplateProcessorService: EmailTemplateProcessorService,
  ) {}

  async sendInvite(
    tenantConnection: DataSource,
    tenantSchema: string,
    email: string,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const userRepository = queryRunner.manager.getRepository(UserEntity);
      const userExists = await userRepository.findOne({
        where: {
          email_id: email,
          is_active: true,
          invite_status: UserInviteStatus.INVITE_NOT_SENT,
        },
        select: ['id', 'email_id', 'is_active', 'invite_status'],
      });

      if (!userExists) {
        throw new NotFoundException('User does not exists');
      }
      await this.storeAndSendInvite(
        queryRunner.manager,
        userExists.id,
        email,
        tenantSchema,
      );
      await queryRunner.commitTransaction();

      return { message: 'Invite sent successfully' };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError(`Failed to send invite for ${email}`, this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Could not send invite, please try again.',
          );
    } finally {
      await queryRunner.release();
    }
  }

  async storeAndSendInvite(
    queryRunnerManager: EntityManager,
    userId: Uuid,
    email: string,
    tenantSchema: string,
  ) {
    try {
      const { plainToken } = await this.storeInvite(
        queryRunnerManager,
        userId,
        email,
      );

      await this.sendInviteMail(
        queryRunnerManager,
        tenantSchema,
        email,
        plainToken,
        UserInviteStatus.INVITE_SENT,
      );
    } catch (error) {
      logError(`Error in invite process for ${email}`, this.logger, error);
      throw error;
    }
  }

  async storeInvite(
    queryRunnerManager: EntityManager,
    userID: Uuid,
    email: string,
  ): Promise<{
    plainToken: string;
  }> {
    const inviteUserRepository =
      queryRunnerManager.getRepository(InviteUserEntity);
    const { plainToken, hashedToken, expiresAt } = await generateToken(
      this.configService,
    );

    try {
      await inviteUserRepository.insert({
        user: { id: userID },
        email: email,
        invite_token: hashedToken,
        expires_at: expiresAt,
      });
      return { plainToken };
    } catch (error) {
      logError('Error storing invite', this.logger, error);
      throw new InternalServerErrorException('Failed to store invite');
    }
  }

  async sendInviteMail(
    queryRunnerManager: EntityManager,
    tenantSchema: string,
    email: string,
    plainInviteToken: string,
    inviteStatus: UserInviteStatus,
  ) {
    try {
      const baseDomain = getConfig().domain;
      const inviteLink = `https://${tenantSchema}.${baseDomain}/set-password?token=${plainInviteToken}`;

      const placeholderContext: PlaceholderContextDto = {
        recipient_email: email,
        placeholder_context: [
          {
            url: inviteLink,
          },
        ],
      };

      await this.emailTemplateProcessorService.processAndSendEmail(
        queryRunnerManager,
        tenantSchema,
        EmailTemplateType.INVITE_SEND,
        placeholderContext,
      );

      await this.updateUserInviteStatus(
        queryRunnerManager,
        email,
        inviteStatus,
        inviteLink,
      );
      return { message: 'Invite sent successfully' };
    } catch (emailError) {
      logError('Error sending invite', this.logger, emailError);
      throw new InternalServerErrorException('Failed to send invite email');
    }
  }

  async resendInviteMail(
    queryRunnerManager: EntityManager,
    tenantSchema: string,
    email: string,
    plainInviteToken: string,
    inviteStatus: UserInviteStatus,
  ) {
    try {
      const baseDomain = getConfig().domain;
      const inviteLink = `https://${tenantSchema}.${baseDomain}/set-password?token=${plainInviteToken}`;

      const placeholderContext: PlaceholderContextDto = {
        recipient_email: email,
        placeholder_context: [
          {
            url: inviteLink,
          },
        ],
      };

      await this.emailTemplateProcessorService.processAndSendEmail(
        queryRunnerManager,
        tenantSchema,
        EmailTemplateType.INVITE_RESEND,
        placeholderContext,
      );

      await this.updateUserInviteStatus(
        queryRunnerManager,
        email,
        inviteStatus,
        inviteLink,
      );
      return { message: 'Invite sent successfully' };
    } catch (emailError) {
      logError('Error sending invite', this.logger, emailError);
      throw new InternalServerErrorException('Failed to send invite email');
    }
  }

  private async updateUserInviteStatus(
    queryRunnerManager: EntityManager,
    email: string,
    inviteStatus: UserInviteStatus,
    inviteLink: string,
  ) {
    try {
      const userRepository = queryRunnerManager.getRepository(UserEntity);
      await userRepository.update(
        { email_id: email },
        { invite_status: inviteStatus, invite_link: inviteLink },
      );
    } catch (updateError) {
      logError(
        `Failed to update invite status for ${email}`,
        this.logger,
        updateError,
      );
    }
  }

  async resendInvite(
    tenantConnection: DataSource,
    tenantSchema: string,
    email: string,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const inviteUserRepository =
        queryRunner.manager.getRepository(InviteUserEntity);

      const invite = await this.getPendingInvite(inviteUserRepository, email);

      const inviteToken = await this.handleTokenExpiration(
        invite,
        inviteUserRepository,
      );

      await this.resendInviteMail(
        queryRunner.manager,
        tenantSchema,
        email,
        inviteToken,
        UserInviteStatus.INVITE_RESENT,
      );
      await queryRunner.commitTransaction();

      return { message: 'Invite resent successfully' };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError(`Failed to resend invite for ${email}`, this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Could not resend invite, please try again.',
          );
    } finally {
      await queryRunner.release();
    }
  }

  private async getPendingInvite(
    inviteUserRepository: Repository<InviteUserEntity>,
    email: string,
  ): Promise<InviteUserEntity> {
    try {
      const invite = await inviteUserRepository.findOne({
        where: { email, isAccepted: false },
        select: ['id', 'email', 'invite_token', 'expires_at', 'isAccepted'],
      });

      if (!invite) {
        throw new NotFoundException('No pending invite found for this email.');
      }

      return invite;
    } catch (error) {
      logError(
        `Error fetching pending invite for ${email}`,
        this.logger,
        error,
      );
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            `Failed to fetch invite for ${email}`,
          );
    }
  }

  private async handleTokenExpiration(
    invite: InviteUserEntity,
    inviteUserRepository: Repository<InviteUserEntity>,
  ): Promise<string> {
    try {
      const now = new Date();

      if (invite.expires_at > now) {
        return invite.invite_token;
      }

      const { plainToken, hashedToken, expiresAt } = await generateToken(
        this.configService,
      );

      await inviteUserRepository.update(invite.id, {
        invite_token: hashedToken,
        expires_at: expiresAt,
      });

      return plainToken;
    } catch (error) {
      logError(
        `Error updating expired invite for ${invite.email}`,
        this.logger,
        error,
      );
      throw new InternalServerErrorException('Error updating invite token.');
    }
  }
}
