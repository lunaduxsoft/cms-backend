import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { DataSource, ILike, QueryRunner } from 'typeorm';
import { ClientEntity } from './entities/client.entity';
import { ClientDetailsDto } from './dto/client-details.dto';
import { CountryEntity } from '../masters/country/entities/country.entity';
import { DEFAULT_ROLE, DEFAULT_USERTYPE } from 'src/constants/app.constant';
import { Uuid } from 'src/common/types/common.type';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { StateEntity } from '../masters/state/entities/state.entity';
import { TimezoneEntity } from '../masters/timezone/entities/timezone.entity';
import { RoleEntity } from '../teams/role/entities/role.entity';
import { InviteUserService } from '../auth-user-invite/invite-user.service';
import { UserEntity } from '../teams/users/entities/user.entity';

@Injectable()
export class ClientManagementService {
  private readonly logger = new Logger(ClientManagementService.name);

  constructor(private readonly inviteUserService: InviteUserService) {}

  async createClientAndUser(
    tenantDataSource: DataSource,
    tenantSchema: string,
    clientDetails: ClientDetailsDto,
  ): Promise<void> {
    const queryRunner = tenantDataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const { users, ...clientDetail } = clientDetails;
      const initialUser = users?.[0];
      if (!initialUser) {
        throw new BadRequestException('At least one user must be provided.');
      }

      await this.createClient(queryRunner, clientDetail);
      const createdUser = await this.createUser(queryRunner, initialUser);

      await this.inviteUserService.storeAndSendInvite(
        queryRunner.manager,
        createdUser.userId,
        initialUser.email_id,
        // initialUser.first_name + ' ' + initialUser.last_name,
        tenantSchema,
      );

      await queryRunner.commitTransaction();

      this.logger.log(`Client and User created successfully`);
    } catch (error) {
      logError('Error creating client and user', this.logger, error);
      await queryRunner.rollbackTransaction();
      throw new InternalServerErrorException(
        'Failed to create client and user',
      );
    } finally {
      await queryRunner.release();
    }
  }

  private async createClient(
    queryRunner: QueryRunner,
    clientDetails: Omit<ClientDetailsDto, 'users'>,
  ): Promise<{ id: Uuid }> {
    const clientRepository = queryRunner.manager.getRepository(ClientEntity);
    const countryRepository = queryRunner.manager.getRepository(CountryEntity);
    const stateRepository = queryRunner.manager.getRepository(StateEntity);

    try {
      const [country, state] = await Promise.all([
        countryRepository.findOne({
          where: { name: clientDetails.country.name },
          select: ['id', 'name'],
        }),
        stateRepository.findOne({
          where: { name: clientDetails.state.name },
          select: ['id', 'name'],
        }),
      ]);

      if (!country || !state) {
        throw new BadRequestException('Invalid country or state.');
      }

      const client = await clientRepository.insert({
        ...clientDetails,
        country: { id: country.id },
        state: { id: state.id },
      });

      return {
        id: client.identifiers[0].id,
      };
    } catch (error) {
      logError('Error creating client', this.logger, error);
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new InternalServerErrorException(
        `Error creating client: ${error.message}`,
      );
    }
  }

  private async createUser(
    queryRunner: QueryRunner,
    initialUser,
  ): Promise<{ userId: Uuid }> {
    const userRepository = queryRunner.manager.getRepository(UserEntity);
    const countryRepository = queryRunner.manager.getRepository(CountryEntity);
    const timezoneRepository =
      queryRunner.manager.getRepository(TimezoneEntity);
    const roleRepository = queryRunner.manager.getRepository(RoleEntity);

    try {
      const [userCountry, timezone, role] = await Promise.all([
        countryRepository.findOne({
          where: { name: initialUser.country.name },
          select: ['id', 'name'],
        }),
        timezoneRepository.findOne({
          where: { name: initialUser.timezone.name },
          select: ['id', 'name'],
        }),
        roleRepository.findOne({
          where: { name: ILike(`%${DEFAULT_ROLE}%`) },
          select: ['id', 'name'],
        }),
      ]);

      if (!userCountry || !timezone || !role) {
        throw new BadRequestException(
          `Invalid country, timezone, or role for user: ${initialUser.email_id}`,
        );
      }

      const createdUser = await userRepository.insert({
        ...initialUser,
        country: { id: userCountry.id },
        timezone: { id: timezone.id },
        roles: [{ id: role.id }],
        user_type: DEFAULT_USERTYPE,
      });

      return { userId: createdUser.identifiers[0].id };
    } catch (error) {
      logError('Error creating user', this.logger, error);
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new InternalServerErrorException(
        `Error creating user: ${error.message}`,
      );
    }
  }
}
