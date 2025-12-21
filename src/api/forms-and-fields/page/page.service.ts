import {
  Injectable,
  NotFoundException,
  Logger,
  InternalServerErrorException,
  ConflictException,
  BadRequestException,
  HttpException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Uuid } from 'src/common/types/common.type';
import { plainToInstance } from 'class-transformer';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { PageEntity } from '../page/entities/page.entity';
import { FormFieldEntity } from '../form-field/entites/form-field.entity';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CreatePageDto } from './dto/create-page.dto';
import { PageDto } from './dto/page.dto';
import { UpdatePageDto } from './dto/update-page.dto';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';

@Injectable()
export class PageService {
  private readonly logger = new Logger(PageService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async createPage(
    tenantConnection: DataSource,
    user: MinimalUserDto,
    createPageData: CreatePageDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const pageRepository = queryRunner.manager.getRepository(PageEntity);
      const formFieldRepository =
        queryRunner.manager.getRepository(FormFieldEntity);

      const { formFields, ...pageData } = createPageData;

      const pageResult = await pageRepository.insert({
        ...pageData,
        created: { id: user.id },
      });
      const pageId = pageResult.identifiers[0].id;

      if (formFields || formFields.length !== 0) {
        const formFieldEntities = formFields.map((formField) => ({
          ...formField,
          page: { id: pageId },
          field: { id: formField.field_id },
          created: { id: user.id },
        }));
        await formFieldRepository.insert(formFieldEntities);
      }
      await queryRunner.commitTransaction();
      return { message: 'Page created successfully', data: { id: pageId } };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      this.logger.error('Error creating Page', error);
      if (error.code === '23505' && error.detail.includes('name')) {
        throw new ConflictException('Page already exists');
      }
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to create page');
    } finally {
      await queryRunner.release();
    }
  }

  async getById(
    tenantConnection: DataSource,
    id: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const pageRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        PageEntity,
      );

      const page = await pageRepository
        .createQueryBuilder('page')
        .leftJoinAndSelect('page.created', 'created')
        .leftJoinAndSelect('page.updated', 'updated')

        .where('page.id = :id', { id })
        .select([
          'page',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.id',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
        ])

        .getOne();

      if (!page) throw new NotFoundException('Page does not exist');
      return {
        data: plainToInstance(PageDto, page, { excludeExtraneousValues: true }),
      };
    } catch (error) {
      this.logger.error(`Error retrieving page ${id}`, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to retrieve page');
    }
  }

  async updatePage(
    tenantConnection: DataSource,
    pageId: Uuid,
    updatePageData: UpdatePageDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const pageRepo = this.repositoryProvider.getRepository(
        tenantConnection,
        PageEntity,
      );

      await pageRepo.update(pageId, {
        ...updatePageData,
        updated: { id: user.id },
      });

      return { message: 'Page updated successfully' };
    } catch (error) {
      this.logger.error('Error updating page', error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to update page');
    }
  }

  async hardDelete(
    tenantConnection: DataSource,
    id: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const pageRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        PageEntity,
      );

      const page = await pageRepository.findOne({
        where: { id },
        relations: ['formFields'],
      });
      if (!page)
        throw new NotFoundException('Page does not exist or already deleted');

      await pageRepository.remove(page);

      return { message: 'Page deleted successfully' };
    } catch (error) {
      this.logger.error(`Error deleting page ${id}`, error);
      throw new InternalServerErrorException('Failed to delete page');
    }
  }
}
