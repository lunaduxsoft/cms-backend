import {
  Injectable,
  Logger,
  InternalServerErrorException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Uuid } from 'src/common/types/common.type';
import { plainToInstance } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { CreateCaseRemarkDto } from './dto/create-case-remark.dto';
import { CaseRemarkEntity } from './entities/case-remark.entity';
import { CaseRemarkListDto } from './dto/case-remark-list.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';

@Injectable()
export class CaseRemarkService {
  private readonly logger = new Logger(CaseRemarkService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async create(
    tenantConnection: DataSource,
    createData: CreateCaseRemarkDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const caseRemarkRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CaseRemarkEntity,
      );

      await caseRemarkRepository.insert({
        ...createData,
        created: { id: user.id },
      });

      return {
        message: 'Case Remark Created Successfully',
      };
    } catch (error) {
      logError('Error Creating New CaseRemark', this.logger, error);
      throw new InternalServerErrorException('Failed to create Case Remark');
    }
  }

  async getAll(
    tenantConnection: DataSource,
    caseId: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const caseRemarkRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CaseRemarkEntity,
      );
      const caseRemarks = await caseRemarkRepository
        .createQueryBuilder('case_remark')
        .leftJoinAndSelect('case_remark.created', 'created')
        .select([
          'case_remark.id',
          'case_remark.case_id',
          'case_remark.remark',
          'case_remark.created_at',
          'created.id',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
        ])
        .orderBy('case_remark.created_at', 'DESC')
        .where('case_remark.case_id= :id', { id: caseId })
        .getMany();

      return {
        data: plainToInstance(CaseRemarkListDto, caseRemarks, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      this.logger.error('Error fetching records', error);
      throw new InternalServerErrorException('Failed to retrieve records');
    }
  }
}
