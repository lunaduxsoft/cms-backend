import {
  Injectable,
  ConflictException,
  NotFoundException,
  Logger,
  InternalServerErrorException,
  BadRequestException,
  HttpException,
} from '@nestjs/common';
import { DataSource, In } from 'typeorm';
import { Uuid } from 'src/common/types/common.type';
import { plainToInstance } from 'class-transformer';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { applyPaginationAndColumns } from 'src/utils/offset-pagination';
import { StatusDto } from 'src/common/dto/toggle-status.dto';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { CreateEmailTemplateDto } from '../dto/create-email-template.dto';
import { EmailTemplateListDto } from '../dto/email-template-list.dto';
import { EmailTemplateEntity } from '../entities/email-template.entity';
import { EmailTemplateDto } from '../dto/email-template.dto';
import {
  PlaceholderResponseDto,
  PlaceholderDto,
} from '../dto/placeholder-response.dto';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { UpdateEmailTemplateDto } from '../dto/update-email-template.dto';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { EmailTemplateProcessorService } from './email-template-processor.service';
import {
  EmailTemplateType,
  CommonPlaceholder,
  UrlPlaceholder,
} from 'src/constants/enums/system.enums';
import { TemplateTypeDto } from '../dto/template-type.dto';

@Injectable()
export class EmailTemplateService {
  private readonly logger = new Logger(EmailTemplateService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    private readonly emailTemplateProcessorService: EmailTemplateProcessorService,
  ) {}

  async create(
    tenantConnection: DataSource,
    createData: CreateEmailTemplateDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const emailTemplateRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        EmailTemplateEntity,
      );

      const existingTemplate = await emailTemplateRepository.findOne({
        where: { template_type: createData.template_type },
      });

      if (existingTemplate) {
        throw new ConflictException(
          'Email Template with this template type already exists',
        );
      }

      await emailTemplateRepository.insert({
        ...createData,
        created: { id: user.id },
      });

      return {
        message: 'Email Template Created Successfully',
      };
    } catch (error) {
      this.logger.error('Error Creating New Email Template', error.stack);
      if (error instanceof ConflictException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to Create Email Template');
    }
  }

  async getAll(
    tenantConnection: DataSource,
    queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<EmailTemplateListDto>> {
    try {
      const emailTemplateRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        EmailTemplateEntity,
      );

      const query = await emailTemplateRepository
        .createQueryBuilder('email_template')
        .select([
          'email_template.id',
          'email_template.template_type',
          'email_template.subject',
          'email_template.is_active',
        ])
        .orderBy('email_template.created_at', 'DESC');

      if (queryParam.q) {
        const searchFields = [
          'email_template.template_type',
          'email_template.subject',
        ];
        const searchQuery = searchFields
          .map((field) => `${field} ILIKE :q`)
          .join(' OR ');
        query.andWhere(`(${searchQuery})`, { q: `%${queryParam.q}%` });
      }

      const [emailTemplatelist, metaDto] =
        await applyPaginationAndColumns<EmailTemplateEntity>(
          query,
          queryParam,
          'email_template',
          {
            skipCount: false,
            takeAll: false,
          },
        );

      return new OffsetPaginatedDto(
        plainToInstance(EmailTemplateListDto, emailTemplatelist, {
          excludeExtraneousValues: true,
        }),
        metaDto,
      );
    } catch (error) {
      this.logger.error('Error fetching Email Templates', error.stack);
      throw new InternalServerErrorException('Failed to retrieve records');
    }
  }

  async getTemplateTypes(): Promise<{ data: TemplateTypeDto[] }> {
    try {
      const templateTypes = Object.keys(EmailTemplateType).map((key) => ({
        key,
        label: key
          .replace(/_/g, ' ')
          .toLowerCase()
          .replace(/\b\w/g, (l) => l.toUpperCase()),
      }));

      return {
        data: plainToInstance(TemplateTypeDto, templateTypes, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      this.logger.error('Error fetching template types', error.stack);
      throw new InternalServerErrorException('Failed to fetch template types');
    }
  }

  async getPlaceholders(
    templateType: EmailTemplateType,
  ): Promise<{ data: PlaceholderResponseDto }> {
    const commonPlaceholders =
      this.convertEnumToPlaceholderDto(CommonPlaceholder);
    const specificPlaceholders =
      this.getSpecificPlaceholdersByTemplateType(templateType);

    return {
      data: {
        common_placeholders: commonPlaceholders,
        template_specific_placeholders: specificPlaceholders,
      },
    };
  }

  private convertEnumToPlaceholderDto(enumObj: any): PlaceholderDto[] {
    return Object.keys(enumObj).map((key) => ({
      key: enumObj[key],
    }));
  }

  private getSpecificPlaceholdersByTemplateType(
    templateType: EmailTemplateType,
  ): PlaceholderDto[] {
    if (templateType.startsWith('INVITE_')) {
      return this.convertEnumToPlaceholderDto(UrlPlaceholder);
    } else if (templateType.startsWith('PASSWORD_')) {
      return this.convertEnumToPlaceholderDto(UrlPlaceholder);
    } else {
      return [];
    }
  }

  async getById(
    tenantConnection: DataSource,
    id: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const emailTemplateRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        EmailTemplateEntity,
      );

      const emailTemplateExists = await emailTemplateRepository
        .createQueryBuilder('emailTemplate')
        .leftJoinAndSelect('emailTemplate.created', 'created')
        .leftJoinAndSelect('emailTemplate.updated', 'updated')
        .select([
          'emailTemplate',
          'created.id',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.id',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
        ])
        .where('emailTemplate.id = :id', { id })
        .getOne();

      if (!emailTemplateExists) {
        throw new NotFoundException('Email Template does not exist');
      }

      return {
        data: plainToInstance(EmailTemplateDto, emailTemplateExists, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      this.logger.error(
        `Error Fetching Email Template with ID ${id}`,
        error.stack,
      );
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to retrieve Email Template');
    }
  }

  async update(
    tenantConnection: DataSource,
    id: Uuid,
    updateData: UpdateEmailTemplateDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const emailTemplateRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        EmailTemplateEntity,
      );

      // Check if template type is being updated and already exists
      if (updateData.template_type) {
        const existingTemplate = await emailTemplateRepository.findOne({
          where: { template_type: updateData.template_type },
        });

        if (existingTemplate && existingTemplate.id !== id) {
          throw new ConflictException(
            'Email Template with this template type already exists',
          );
        }
      }

      const result = await emailTemplateRepository.update(id, {
        updated: { id: user.id },
        ...updateData,
      });

      if (result.affected === 0) {
        throw new NotFoundException('Email Template does not exist');
      }

      return {
        message: 'Email Template Updated Successfully',
      };
    } catch (error) {
      this.logger.error(
        `Error Updating Email Template with ID ${id}`,
        error.stack,
      );
      if (
        error instanceof ConflictException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to update Email Template');
    }
  }

  async toggleStatus(
    tenantConnection: DataSource,
    updateIDs: StatusDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const emailTemplateRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        EmailTemplateEntity,
      );

      const result = await emailTemplateRepository.update(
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
      this.logger.error(`Error Updating with ID ${updateIDs}`, error.stack);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to update status');
    }
  }
}
