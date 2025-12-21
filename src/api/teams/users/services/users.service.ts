import { DataSource, In } from 'typeorm';
import {
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { CreateUserDto } from '../dto/create-user.dto';
import { UserDto } from '../dto/user.dto';
import { plainToInstance } from 'class-transformer';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { Uuid } from 'src/common/types/common.type';
import { UpdateUserDto } from '../dto/update-user.dto';
import { UserListDto } from '../dto/user-list.dto';
import { UserEntity } from '../entities/user.entity';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { applyPaginationAndColumns } from 'src/utils/offset-pagination';
import { MinimalUserDto } from '../dto/minimal-user.dto';
import { StatusDto } from 'src/common/dto/toggle-status.dto';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { InviteUserService } from 'src/api/auth-user-invite/invite-user.service';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class UserService {
  private readonly logger = new Logger(UserService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    private readonly inviteUserService: InviteUserService,
    private readonly configService: ConfigService,
  ) {}

  async create(
    tenantConnection: DataSource,
    tenantSchema: string,
    createData: CreateUserDto,
    user: MinimalObjectDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const userRepository = queryRunner.manager.getRepository(UserEntity);

      const createdUser = await userRepository.save({
        ...createData,
        country: { id: createData.country_id },
        timezone: { id: createData.timezone_id },
        ...(createData.group_ids?.length
          ? { groups: createData.group_ids.map((groupId) => ({ id: groupId })) }
          : {}),
        roles: createData.role_ids.map((roleId) => ({ id: roleId })),
        created: { id: user.id },
      });

      if (createData.send_invite) {
        await this.inviteUserService.storeAndSendInvite(
          queryRunner.manager,
          createdUser.id,
          createData.email_id,
          tenantSchema,
        );
      }

      await queryRunner.commitTransaction();
      return {
        message: 'User created successfully',
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();

      this.logger.error('Error creating new user', error);
      if (error instanceof HttpException) {
        throw error;
      }
      if (error.code === '23505' || error.detail.includes('name')) {
        throw new ConflictException('User already exists');
      }
      throw new InternalServerErrorException('Failed to create user');
    } finally {
      await queryRunner.release();
    }
  }

  async getAll(
    tenantConnection: DataSource,
    queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<UserListDto>> {
    try {
      const userRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        UserEntity,
      );
      const query = await userRepository
        .createQueryBuilder('user')
        .leftJoinAndMapMany('user.groups', 'user.groups', 'group')
        .leftJoinAndMapMany('user.roles', 'user.roles', 'role')
        .leftJoinAndSelect('user.reporting_manager', 'reporting_manager')
        .orderBy('user.created_at', 'DESC')
        .select([
          'user.id',
          'user.reference_id',
          'user.employee_id',
          'user.first_name',
          'user.middle_name',
          'user.last_name',
          'user.email_id',
          'user.mobile_number',
          'user.designation',
          'user.invite_status',
          'user.is_active',
          'user.invite_link',
          'user.created_at',
          'group.id',
          'group.name',
          'role.id',
          'role.name',
          'reporting_manager.first_name',
          'reporting_manager.middle_name',
          'reporting_manager.last_name',
        ])
        .orderBy('user.is_active', 'DESC')
        .addOrderBy('user.created_at', 'DESC');

      if (queryParam.q) {
        // Add all searchable string columns
        const searchFields = [
          'user.employee_id',
          'user.reference_id',
          'user.first_name',
          'user.middle_name',
          'user.middle_name',
          'user.last_name',
          'user.email_id',
          'user.mobile_number',
          'user.designation',
          'user.invite_status',
          'group.name',
          'role.name',
          'reporting_manager.first_name',
          'reporting_manager.middle_name',
          'reporting_manager.last_name',
        ];
        const searchQuery = searchFields
          .map((field) => `${field} ILIKE :q`)
          .join(' OR ');

        query.andWhere(`(${searchQuery})`, { q: `%${queryParam.q}%` });
      }
      const [userlist, metaDto] = await applyPaginationAndColumns<UserEntity>(
        query,
        queryParam,
        'user',
        {
          skipCount: false,
          takeAll: false,
        },
      );
      return new OffsetPaginatedDto(
        plainToInstance(UserListDto, userlist, {
          excludeExtraneousValues: true,
        }),
        metaDto,
      );
    } catch (error) {
      this.logger.error('Error Fetching Users', error);
      throw new InternalServerErrorException('Failed to Retrieve Users');
    }
  }

  async getById(
    tenantConnection: DataSource,
    id: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const userRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        UserEntity,
      );
      const userExists = await userRepository
        .createQueryBuilder('user')
        .leftJoinAndSelect('user.reporting_manager', 'reporting_manager')
        .leftJoinAndSelect('user.created', 'created')
        .leftJoinAndSelect('user.updated', 'updated')
        .leftJoinAndSelect('user.groups', 'group')
        .leftJoinAndSelect('user.roles', 'role')
        .select([
          'user',
          'reporting_manager.id',
          'reporting_manager.first_name',
          'reporting_manager.middle_name',
          'reporting_manager.last_name',
          'created.id',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.id',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
          'group.id',
          'group.name',
          'role.id',
          'role.name',
        ])
        .where('user.id = :id', { id })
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
      logError(`Error fetching user with id ${id}`, this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to retrieve user');
    }
  }

  async update(
    tenantConnection: DataSource,
    id: Uuid,
    updateData: UpdateUserDto,
    user: MinimalObjectDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const userRepository = queryRunner.manager.getRepository(UserEntity);

      const { role_ids, group_ids, ...restUpdateData } = updateData;
      const result = await userRepository.update(id, {
        ...restUpdateData,
        updated: { id: user.id },
      });

      if (result.affected === 0) {
        throw new NotFoundException('User does not exist');
      }

      if (role_ids && role_ids !== undefined) {
        // first delete existing mappings
        await queryRunner.manager
          .createQueryBuilder()
          .delete()
          .from('user_roles')
          .where('user_id = :userId', { userId: id })
          .execute();

        // insert new mappings
        await queryRunner.manager
          .createQueryBuilder()
          .insert()
          .into('user_roles')
          .values(
            role_ids.map((roleId) => ({
              user_id: id,
              role_id: roleId,
            })),
          )
          .execute();
      }

      if (group_ids && group_ids !== undefined) {
        await queryRunner.manager
          .createQueryBuilder()
          .delete()
          .from('user_groups')
          .where('user_id = :userId', { userId: id })
          .execute();

        await queryRunner.manager
          .createQueryBuilder()
          .insert()
          .into('user_groups')
          .values(
            group_ids.map((groupId) => ({
              user_id: id,
              group_id: groupId,
            })),
          )
          .execute();
      }

      await queryRunner.commitTransaction();

      return {
        message: 'User Updated Successfully',
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError(`Error Updating User with ID ${id}`, this.logger, error);
      if (error.code === '23505' || error.detail.includes('name')) {
        throw new ConflictException('User Already Exists');
      }
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to Update User');
    } finally {
      await queryRunner.release();
    }
  }

  async toggleStatus(
    tenantConnection: DataSource,
    updateIDs: StatusDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const userRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        UserEntity,
      );
      const result = await userRepository.update(
        { id: In(updateIDs.ids) },
        {
          is_active: () => 'NOT is_active',
          updated: { id: user.id },
        },
      );

      if (result.affected === 0) {
        throw new NotFoundException('No records found for the provided IDs');
      }

      return { message: 'Status updated successfully' };
    } catch (error) {
      this.logger.error(`Error Updating with ID ${updateIDs}`, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to Update Status');
    }
  }

  async softDelete(
    tenantConnection: DataSource,
    id: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const userRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        UserEntity,
      );
      const result = await userRepository.softDelete(id);

      if (result.affected === 0) {
        throw new NotFoundException('User does not exist or already deleted');
      }
      return { message: 'User deleted successfully' };
    } catch (error) {
      this.logger.error(`Error Deleting User with ID ${id}`, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to delete user');
    }
  }
}
