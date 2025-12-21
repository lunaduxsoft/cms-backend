import {
  Injectable,
  NotFoundException,
  Logger,
  InternalServerErrorException,
  HttpException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { plainToInstance } from 'class-transformer';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { InvestigationConfigurationEntity } from './entities/investigation-configuration.entity';
import { InvestigationConfigurationDto } from './dto/investigation-configuration.dto';
import { CreateInvestigationConfigurationDto } from './dto/create-investigation-configuration.dto';
import { UpdateInvestigationConfigurationDto } from './dto/update-investigation-configuration.dto';
import { InvestigationConfigurationFormMappingEntity } from './entities/investigation-configuration-form-mapping.entity';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { Uuid } from 'src/common/types/common.type';

@Injectable()
export class InvestigationConfigurationService {
  private readonly logger = new Logger(InvestigationConfigurationService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async create(
    tenantConnection: DataSource,
    createData: CreateInvestigationConfigurationDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const investigationConfigurationRepository =
        queryRunner.manager.getRepository(InvestigationConfigurationEntity);
      const investigationConfigurationFormMappingRepository =
        queryRunner.manager.getRepository(
          InvestigationConfigurationFormMappingEntity,
        );

      const { form_ids, ...restCreateData } = createData;
      const investigationConfigResult =
        await investigationConfigurationRepository.insert({
          ...restCreateData,
          is_group_mapped: !!restCreateData.group_id,
          created: { id: user.id },
        });

      const investigationConfigId = investigationConfigResult.identifiers[0].id;

      if (form_ids && form_ids.length > 0) {
        const formIdEntities = form_ids.map((formId) => ({
          investigation_configuration_id: investigationConfigId,
          form_id: formId,
        }));

        await investigationConfigurationFormMappingRepository.insert(
          formIdEntities,
        );
      }

      await queryRunner.commitTransaction();
      return {
        message: 'Investigation Configuration set successfully.',
      };
    } catch (error) {
      logError('Error setting Investigation Configuration', this.logger, error);
      await queryRunner.rollbackTransaction();
      throw new InternalServerErrorException(
        'Failed to set Investigation Configuration.',
      );
    } finally {
      await queryRunner.release();
    }
  }

  async getInvestigationConfiguration(
    tenantConnection: DataSource,
  ): Promise<CommonResponseDto> {
    try {
      const investigationConfigurationRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          InvestigationConfigurationEntity,
        );
      const configurationExists = await investigationConfigurationRepository
        .createQueryBuilder('investigationConfiguration')
        .leftJoinAndSelect(
          'investigationConfiguration.investigation_configuration_form_mapping',
          'investigation_configuration_form_mapping',
        )
        .leftJoinAndSelect('investigationConfiguration.created', 'created')
        .leftJoinAndSelect('investigationConfiguration.updated', 'updated')
        .select([
          'investigationConfiguration',
          'investigation_configuration_form_mapping.form_id',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
        ])
        .getOne();

      if (!configurationExists) {
        throw new NotFoundException('Investigation Configuration not set');
      }
      return {
        data: plainToInstance(
          InvestigationConfigurationDto,
          configurationExists,
          {
            excludeExtraneousValues: true,
          },
        ),
      };
    } catch (error) {
      this.logger.error(`Error Fetching Investigation Configuration `, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to retreive Investigation Configuration',
          );
    }
  }

  async update(
    tenantConnection: DataSource,
    investigationConfigId: Uuid,
    updateData: UpdateInvestigationConfigurationDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const investigationConfigurationRepository =
        queryRunner.manager.getRepository(InvestigationConfigurationEntity);
      const investigationConfigurationFormMappingRepository =
        queryRunner.manager.getRepository(
          InvestigationConfigurationFormMappingEntity,
        );

      const { form_ids, group_id, ...restUpdateData } = updateData;
      const result = await investigationConfigurationRepository.update(
        investigationConfigId,
        {
          ...restUpdateData,
          group_id: group_id ?? null,
          is_group_mapped: !!group_id,
          updated: { id: user.id },
        },
      );
      if (result.affected === 0) {
        throw new NotFoundException(
          'Investigation Configuration does not exist',
        );
      }

      if (form_ids && form_ids.length > 0) {
        const result =
          await investigationConfigurationFormMappingRepository.delete({
            investigation_configuration_id: investigationConfigId,
          });

        if (result.affected === 0) {
          throw new NotFoundException(
            'Case WorkFlow Creation Rule do not exist or already deleted',
          );
        }

        const formIdEntities = form_ids.map((formId) => ({
          investigation_configuration_id: investigationConfigId,
          form_id: formId,
        }));

        await investigationConfigurationFormMappingRepository.insert(
          formIdEntities,
        );
      }
      await queryRunner.commitTransaction();

      return {
        message: 'Investigation Configuration updated successfully',
      };
    } catch (error) {
      logError(
        `Error Updating Investigation Configuration`,
        this.logger,
        error,
      );
      await queryRunner.rollbackTransaction();

      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to update Investigation Configuration',
          );
    } finally {
      await queryRunner.release();
    }
  }
}
