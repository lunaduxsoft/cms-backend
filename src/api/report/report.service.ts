//working code report.serviese

//my code
import {
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { DataSource, SelectQueryBuilder } from 'typeorm';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { plainToInstance } from 'class-transformer';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { applyPaginationAndColumns } from 'src/utils/offset-pagination';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { Uuid } from 'src/common/types/common.type';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { CreateReportDto } from './dto/create-report.dto';
import { UpdateReportDto } from './dto/update-report.dto';
import { ReportEntity } from './entities/report.entity';
import { ReportConditionEntity } from './entities/report-condition.entity';
import { ReportColumnEntity } from './entities/report-column.entity';
import { ReportCaseDetailsEntity } from './entities/report-case-details.entity';
import { ReportLogEntity } from './entities/report-log.entity';
import { ReportListDto } from './dto/report-list.dto';
import { UpdateReportLogDto } from './dto/report-log.dto';
import { ReportDto } from './dto/report.dto';
import * as XLSX from 'xlsx';
import { EntityLevelEntity } from 'src/api/entity-hierarchy-module/entity-level/entities/entity-level.entity';
import { ReportFilterFields } from './constants/report-filter-fields.constant';
import { EntityHierarchyEntity } from 'src/api/entity-hierarchy-module/entity-hierarchy/entities/entity-hierarchy.entity';
import {
  ReportStatusDto,
  ReportHistoryDto,
  ReportDownloadDto,
} from './dto/report-generation-response.dto';
import { ReportStatus } from 'src/constants/enums/system.enums';
import { applyReportConditions } from './utils/report-conditions.util';
import { formatDateFriendly } from './utils/date-formatter.util';
import { CaseEntity } from '../case-management/case/entities/case.entity';
import { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';
import { ReportFormMappingEntity } from './entities/report-form-mapping.entity';

@Injectable()
export class ReportService {
  private readonly logger = new Logger(ReportService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    @InjectQueue('report-generation')
    private readonly reportQueue: Queue,
  ) {}

  async create(
    tenantConnection: DataSource,
    createReport: CreateReportDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    // --- 1. START TRANSACTION SETUP ---
    // This QueryRunner manages the transaction for all inserts and the eventual commit/rollback.
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Use the QueryRunner's manager for ALL repository operations
      const reportRepository = queryRunner.manager.getRepository(ReportEntity);

      const existingReport = await reportRepository.findOne({
        where: { name: createReport.name },
      });

      if (existingReport) {
        throw new ConflictException('Report name already exists');
      }

      // --- REPOSITORIES SETUP (Using queryRunner.manager) ---
      const reportFormMappingRepository = queryRunner.manager.getRepository(
        ReportFormMappingEntity,
      );
      const reportConditionRepository = queryRunner.manager.getRepository(
        ReportConditionEntity,
      );
      const reportColumnRepository =
        queryRunner.manager.getRepository(ReportColumnEntity);
      const reportCaseDetailsRepository = queryRunner.manager.getRepository(
        ReportCaseDetailsEntity,
      );
      const logRepository = queryRunner.manager.getRepository(ReportLogEntity);
      // --- END REPOSITORIES SETUP ---

      const {
        rules,
        columns,
        case_details,
        form_type_ids,
        form_ids,
        ...restReportData
      } = createReport;

      // 1. INSERT MAIN REPORT (Obtains ID, remains uncommitted)
      const reportResult = await reportRepository.insert({
        ...restReportData,
        created: { id: user.id },
      });
      const createdReportId = reportResult.identifiers[0].id;

      // 2. INSERT LOG ENTRY (Sets status to IN_PROGRESS, remains uncommitted)
      const logResult = await logRepository.insert({
        report: { id: createdReportId },
        status: ReportStatus.IN_PROGRESS,
        created: { id: user.id },
      });
      const createdLogId = logResult.identifiers[0].id;

      // 3. INSERT RELATED DATA (Mappings, Rules, Columns) - All uncommitted

      // Mappings
      if (
        form_ids?.length > 0 &&
        form_type_ids?.length > 0 &&
        form_ids.length === form_type_ids.length
      ) {
        const formMappings = form_ids.map((formId, index) => ({
          report: { id: createdReportId },
          form: { id: formId },
          form_type: { id: form_type_ids[index] },
          created: { id: user.id },
        }));
        await reportFormMappingRepository.insert(formMappings);
      } else {
        this.logger.warn(
          `Report ${createdReportId} created without form mappings.`,
        );
      }

      // Rules
      if (rules?.length > 0) {
        const reportConditionEntities = rules.map((rule) => ({
          ...rule,
          report: { id: createdReportId },
          column_name: rule.column_name ?? null,
          column_id: rule.column_id ?? null,
          column_type: rule.column_type ?? null,
          created: { id: user.id },
        }));
        await reportConditionRepository.insert(reportConditionEntities);
      }

      // Columns
      if (columns?.length > 0) {
        const columnEntities = columns.map((column) => ({
          sequence_order: column.sequence_order,
          form_field: { id: column.form_field_id },
          report: { id: createdReportId },
          created: { id: user.id },
        }));
        await reportColumnRepository.insert(columnEntities);
      }

      // Case Details
      if (case_details?.length > 0) {
        const caseDetailsEntities = case_details.map((caseDetail) => ({
          sequence_order: caseDetail.sequence_order,
          column_name: caseDetail.column_name ?? null,
          column_id: caseDetail.column_id ?? null,
          report: { id: createdReportId },
          created: { id: user.id },
        }));
        await reportCaseDetailsRepository.insert(caseDetailsEntities);
      }
      await queryRunner.commitTransaction();
      // 4. GENERATE REPORT (Generation must succeed, uses data uncommitted in this transaction)
      const generated = await this.generate(tenantConnection, createdReportId);

      // 5. UPDATE LOG (If generate succeeded, update status and save file data)
      await logRepository.update(createdLogId, {
        status: ReportStatus.COMPLETED,
        excel_buffer_base64: generated.excelBuffer.toString('base64'),
      });

      // 6. COMMIT TRANSACTION
      // All related entities and generation succeeded. Commit the changes.

      return {
        message: 'Report created and generated successfully',
        report_id: createdReportId,
        generated_data: generated.formattedData ?? [], // Using formattedData based on log structure
        excel_buffer_base64: generated.excelBuffer?.toString('base64') ?? null,
      };
    } catch (error) {
      // --- ROLLBACK TRANSACTION ---
      // If ANY step (insertion, generation, or log update) failed, rollback all changes.
      await queryRunner.rollbackTransaction();

      logError('Error creating Report', this.logger, error);

      // Handle common exceptions
      if (error instanceof ConflictException) {
        throw error;
      }
      if (error.code === '23505') {
        throw new ConflictException('Report with this name already exists');
      }
      if (error.code === '42P01') {
        // Catch relation does not exist errors (missing tables)
        throw new InternalServerErrorException(
          'Database configuration error: Missing required tables.',
        );
      }

      throw new InternalServerErrorException('Failed to create Report');
    } finally {
      // --- RELEASE QUERY RUNNER ---
      await queryRunner.release();
    }
  }
  async getAll(
    queryParam: QueryParamOptionsDto,
    tenantConnection: DataSource,
  ): Promise<OffsetPaginatedDto<ReportListDto>> {
    try {
      const reportRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        ReportEntity,
      );

      const query = await reportRepository
        .createQueryBuilder('report')
        .leftJoinAndSelect('report.created', 'created')
        .select([
          'report.id',
          'report.name',
          'report.description',
          'report.created_at',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
        ])
        .orderBy('report.created_at', 'DESC');

      if (queryParam.q) {
        query.andWhere('report.name ILIKE :q', { q: `%${queryParam.q}%` });
      }

      const [list, metaDto] = await applyPaginationAndColumns(
        query,
        queryParam,
        'report',
        { skipCount: false, takeAll: false },
      );

      return new OffsetPaginatedDto(
        plainToInstance(ReportListDto, list, {
          excludeExtraneousValues: true,
        }),
        metaDto,
      );
    } catch (error) {
      this.logger.error('Error fetching Report', error);
      throw new InternalServerErrorException('Failed to retrieve Report');
    }
  }

  async getById(tenantConnection: DataSource, reportId: Uuid): Promise<any> {
    try {
      const reportRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        ReportEntity,
      );

      const report = await reportRepository
        .createQueryBuilder('report')
        .leftJoinAndSelect('report.report_condition', 'report_condition')
        .leftJoinAndSelect('report.report_columns', 'report_columns')
        .leftJoinAndSelect('report.case_details', 'case_details')
        .leftJoinAndSelect('report_columns.form_field', 'form_field')
        .leftJoinAndSelect('report.form', 'form')
        .leftJoinAndSelect('report.form_type', 'form_type')
        .leftJoinAndSelect('report.created', 'created')
        .leftJoinAndSelect('report.updated', 'updated')
        .select([
          'report',
          'report_condition',
          'report_columns',
          'case_details',
          'form_field.id',
          'form_field.name',
          'form_type.id',
          'form_type.name',
          'form.id',
          'form.name',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
        ])
        .where('report.id = :id', {
          id: reportId,
        })
        .getOne();

      if (!report) throw new NotFoundException('Report does not exist');

      return {
        data: plainToInstance(ReportDto, report, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      this.logger.error('Error fetching Report', error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to retrieve Report');
    }
  }

  async getFilters(tenantConnection: DataSource): Promise<any> {
    try {
      const filters = [];

      const entityLevelRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        EntityLevelEntity,
      );

      const entity_levels = await entityLevelRepository
        .createQueryBuilder('entity_level')
        .select([
          'entity_level.id',
          'entity_level.name',
          'entity_level.level_hierarchy',
          'entity_level.is_active',
        ])
        .orderBy('entity_level.level_hierarchy', 'ASC')
        .where('entity_level.is_active = true')
        .getMany();

      const entityHierarchyRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        EntityHierarchyEntity,
      );

      const entityLevelsWithValues = await Promise.all(
        entity_levels.map(async (level) => {
          const values = await entityHierarchyRepository
            .createQueryBuilder('entity')
            .select([
              'entity.id',
              'entity.name',
              'entity.level_hierarchy_id',
              'entity.is_active',
            ])
            .where('entity.level_hierarchy_id = :id', {
              id: level.level_hierarchy,
            })
            .andWhere('entity.is_active = true')
            .getMany();

          return {
            ...level,
            values,
          };
        }),
      );

      filters.push({
        entity_levels: entityLevelsWithValues,
      });

      const fieldPromises = ReportFilterFields.map(async (field) => {
        if (field.foreign_key) {
          const fieldRepository = this.repositoryProvider.getRepository(
            tenantConnection,
            field.reference,
          );

          const values = await fieldRepository
            .createQueryBuilder()
            .select(field.selectKey)
            .orderBy('created_at', 'ASC')
            .where(`"is_active" = true`)
            .getRawMany();

          return {
            ...field,
            values,
          };
        } else {
          return field;
        }
      });

      const resolvedFields = await Promise.all(fieldPromises);
      filters.push(...resolvedFields);

      return {
        data: filters,
      };
    } catch (error) {
      logError('Error fetching report filter metadata', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to fetch report filter metadata',
      );
    }
  }

  async update(
    tenantConnection: DataSource,
    reportId: Uuid,
    updateReport: UpdateReportDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const reportRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        ReportEntity,
      );
      const reportConditionRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        ReportConditionEntity,
      );
      const reportColumnRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        ReportColumnEntity,
      );
      const reportCaseDetailsRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        ReportCaseDetailsEntity,
      );

      // Check if report exists
      const existingReport = await reportRepository.findOne({
        where: { id: reportId },
      });

      if (!existingReport) {
        throw new NotFoundException('Report does not exist');
      }

      const { rules, columns, case_details, ...restReportData } = updateReport;

      // Update main report entity
      const updateData: any = {
        ...restReportData,
        updated: { id: user.id },
      };

      if (updateReport.form_type_id) {
        updateData.form_type = { id: updateReport.form_type_id };
      }

      if (updateReport.form_id) {
        updateData.form = { id: updateReport.form_id };
      }

      const updateResult = await reportRepository.update(reportId, updateData);

      if (updateResult.affected === 0) {
        throw new NotFoundException('Report does not exist');
      }

      // Handle rules (report_condition) - delete existing and insert new ones
      if (rules !== undefined) {
        await reportConditionRepository.delete({ report: { id: reportId } });

        if (rules.length > 0) {
          const reportConditionEntities = rules.map((rule) => ({
            ...rule,
            report: { id: reportId },
            column_name: rule.column_name ?? null,
            column_id: rule.column_id ?? null,
            created: { id: user.id },
          }));

          await reportConditionRepository.insert(reportConditionEntities);
        }
      }

      // Handle columns (report_columns) - delete existing and insert new ones
      if (columns !== undefined) {
        await reportColumnRepository.delete({ report: { id: reportId } });

        if (columns.length > 0) {
          const columnEntities = columns.map((column) => ({
            sequence_order: column.sequence_order,
            form_field: { id: column.form_field_id },
            report: { id: reportId },
            created: { id: user.id },
          }));

          await reportColumnRepository.insert(columnEntities);
        }
      }

      // Handle case_details - delete existing and insert new ones
      if (case_details !== undefined) {
        await reportCaseDetailsRepository.delete({ report: { id: reportId } });

        if (case_details.length > 0) {
          const caseDetailsEntities = case_details.map((caseDetail) => ({
            sequence_order: caseDetail.sequence_order,
            column_name: caseDetail.column_name ?? null,
            column_id: caseDetail.column_id ?? null,
            report: { id: reportId },
            created: { id: user.id },
          }));

          await reportCaseDetailsRepository.insert(caseDetailsEntities);
        }
      }

      return {
        message: 'Report updated Successfully',
      };
    } catch (error) {
      logError('Error updating Report', this.logger, error);
      if (error.code === '23505') {
        throw new ConflictException('Report with this name already exists');
      }
      if (error instanceof NotFoundException) {
        throw error;
      }

      throw new InternalServerErrorException('Failed to update Report');
    }
  }

  async softDelete(
    tenantConnection: DataSource,
    reportId: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const reportRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        ReportEntity,
      );

      const result = await reportRepository.softDelete(reportId);

      if (result.affected === 0) {
        throw new NotFoundException('Report does not exist or already deleted');
      }

      return {
        message: 'Report deleted successfully',
      };
    } catch (error) {
      this.logger.error(`Error deleting Report with ID ${reportId}`, error);
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to delete Report');
    }
  }

  async generateAsync(
    tenantConnection: DataSource,
    tenantSchema: string,
    reportId: Uuid,
    user: MinimalUserDto,
  ): Promise<any> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const reportRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        ReportEntity,
      );

      const report = await reportRepository.findOne({
        where: { id: reportId },
        select: ['id', 'name'],
      });
      console.log('ppppppppp - generateAsync');
      if (!report) {
        throw new NotFoundException(`Report with ID ${reportId} not found`);
      }

      const logRepository = queryRunner.manager.getRepository(ReportLogEntity);

      const logResult = await logRepository.insert({
        report: { id: reportId },
        status: ReportStatus.IN_PROGRESS,
        created: { id: user.id },
      });

      await queryRunner.commitTransaction();

      await this.reportQueue.add('generate-report', {
        logId: logResult.identifiers[0].id,
        reportId,
        tenantSchema: tenantSchema,
        user: user,
      });

      return {
        log_id: logResult.identifiers[0].id,
        report_id: reportId,
        status: ReportStatus.PENDING,
        message: 'Report generation started.',
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError('Error starting report generation', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to start report generation');
    } finally {
      await queryRunner.release();
    }
  }

  async getGenerationStatus(
    tenantConnection: DataSource,
    logId: Uuid,
  ): Promise<{ data: ReportStatusDto }> {
    try {
      const logRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        ReportLogEntity,
      );

      const log = await logRepository
        .createQueryBuilder('log')
        .leftJoinAndSelect('log.report', 'report')
        .leftJoinAndSelect('log.created', 'created')
        .select([
          'log',
          'report.id',
          'report.name',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
        ])
        .where('log.id = :logId', { logId })
        .getOne();

      if (!log) {
        throw new NotFoundException('Report generation job not found');
      }

      return {
        data: plainToInstance(ReportStatusDto, log, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      this.logger.error('Error fetching generation status', error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to fetch generation status');
    }
  }

  async getHistory(
    queryParam: QueryParamOptionsDto,
    tenantConnection: DataSource,
    reportId: Uuid,
  ): Promise<OffsetPaginatedDto<ReportHistoryDto>> {
    try {
      const logRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        ReportLogEntity,
      );

      const query = logRepository
        .createQueryBuilder('log')
        .leftJoinAndSelect('log.report', 'report')
        .leftJoinAndSelect('log.created', 'created')
        .select([
          'log',
          'report.id',
          'report.name',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
        ])
        .where('log.report.id = :reportId', { reportId })
        .orderBy('log.created_at', 'DESC');

      if (queryParam.q) {
        query.andWhere('log.report.name ILIKE :q', { q: `%${queryParam.q}%` });
      }

      const [list, metaDto] = await applyPaginationAndColumns(
        query,
        queryParam,
        'report',
        { skipCount: false, takeAll: false },
      );

      return new OffsetPaginatedDto(
        plainToInstance(ReportHistoryDto, list, {
          excludeExtraneousValues: true,
        }),
        metaDto,
      );
    } catch (error) {
      this.logger.error('Error fetching generation history', error);
      throw new InternalServerErrorException(
        'Failed to retrieve generation history',
      );
    }
  }

  async download(
    tenantConnection: DataSource,
    logId: Uuid,
  ): Promise<{ data: ReportDownloadDto }> {
    try {
      const logRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        ReportLogEntity,
      );

      const log = await logRepository
        .createQueryBuilder('log')
        .leftJoinAndSelect('log.report', 'report')
        .select(['log.excel_buffer_base64', 'report.name'])
        .where('log.id = :id', { id: logId })
        .andWhere('log.status = :status', { status: ReportStatus.COMPLETED })
        .getOne();

      if (!log || !log.excel_buffer_base64) {
        throw new NotFoundException('Report file not found or not ready');
      }

      return {
        data: plainToInstance(ReportDownloadDto, log, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      this.logger.error('Error downloading report', error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to download report');
    }
  }

  async updateLog(
    tenantConnection: DataSource,
    logId: Uuid,
    updateData: UpdateReportLogDto,
  ): Promise<void> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const logRepository = queryRunner.manager.getRepository(ReportLogEntity);
      const result = await logRepository.update(logId, {
        ...updateData,
      });
      if (result.affected === 0) {
        throw new NotFoundException('Report Log does not exist');
      }
      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      this.logger.error('Error updating report log', error);
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async generate(tenantConnection: DataSource, reportId: Uuid): Promise<any> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // --- 1. Fetch Report Configuration and Selected Forms (NO CHANGE) ---
      const reportRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        ReportEntity,
      );
      const reportFormMappingRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        ReportFormMappingEntity,
      );

      const reportPromise = reportRepository
        .createQueryBuilder('report')
        .leftJoinAndSelect('report.report_condition', 'report_condition')
        .leftJoinAndSelect('report.report_columns', 'report_columns')
        .leftJoinAndSelect('report.case_details', 'case_details')
        .leftJoinAndSelect('report_columns.form_field', 'form_field')
        .where('report.id = :id', { id: reportId })
        .getOne();

      const selectedFormsPromise = reportFormMappingRepository
        .createQueryBuilder('rfm')
        .select(['rfm.form_id AS "formId"', 'rfm.form_type_id AS "formTypeId"'])
        .where('rfm.report_id = :reportId', { reportId })
        .getRawMany();

      const [report, selectedFormsRaw] = await Promise.all([
        reportPromise,
        selectedFormsPromise,
      ]);

      if (!report) {
        throw new NotFoundException(`Report with ID ${reportId} not found`);
      }

      const selectedFormTypeIds = selectedFormsRaw.map(
        (r: any) => r.formTypeId,
      );
      const selectedFormIds = selectedFormsRaw.map((r: any) => r.formId);

      if (selectedFormIds.length === 0) {
        this.logger.log(
          `No forms selected for report ${reportId}. Returning 0 cases.`,
        );
        return {
          excelBuffer: XLSX.write(XLSX.utils.book_new(), {
            type: 'buffer',
            bookType: 'xlsx',
          }),
          reportName: report.name,
          formatted_data: [],
        };
      }

      const reportColumns = report.report_columns || [];
      const reportConditions = report.report_condition || [];
      const caseDetails = report.case_details || [];
      const formFieldIds = reportColumns.map((column) => column.form_field.id);
      const hasColumnIdConditions = reportConditions.some(
        (condition) => condition.column_id && !condition.column_name,
      );

      // We are joining Form Submission directly to Case, filtering by the required form IDs.
      const caseQueryBuilder = queryRunner.manager
        .getRepository(CaseEntity)
        .createQueryBuilder('case')

        // BASE JOINS (System, User, Hierarchy - no change)
        .leftJoinAndSelect('case.product_type', 'product_type')
        .leftJoinAndSelect(
          'case.incident_categorization',
          'incident_categorization',
        )
        .leftJoinAndSelect('case.case_status', 'case_status')
        .leftJoinAndSelect('case.case_assignment', 'case_assignment')
        .leftJoinAndSelect('case_assignment.assigned_user', 'assigned_user')
        .leftJoinAndSelect('case_assignment.assigned_group', 'assigned_group')
        .leftJoinAndSelect('case.created', 'created')
        .leftJoinAndSelect('case.updated', 'updated')
        .leftJoinAndSelect(
          'case.entity_hierarchy_mapping',
          'entity_hierarchy_mapping',
        )
        .leftJoinAndSelect(
          'entity_hierarchy_mapping.level_hierarchy',
          'level_hierarchy',
        )
        .leftJoinAndSelect('entity_hierarchy_mapping.entity', 'entity')

        .innerJoin(
          // Use INNER JOIN to only fetch cases that have a submission for the selected forms
          'case.form_submission',
          'form_submission',
          'form_submission.form_id IN (:...selectedFormIds) AND form_submission.case_id = case.id',
          { selectedFormIds },
        )

        // Join details back up from the form submission
        .leftJoinAndSelect(
          'form_submission.investigation_mapping',
          'investigation_mapping',
        )
        .leftJoinAndSelect('form_submission.notice_mapping', 'notice_mapping')

        // Join Form Field Submission (Only for required fields)
        .leftJoinAndSelect(
          'form_submission.form_field_submission',
          'form_field_submission',
          formFieldIds.length > 0
            ? 'form_field_submission.form_field_id IN (:...formFieldIds)'
            : '1=1',
          formFieldIds.length > 0 ? { formFieldIds } : {},
        )
        .leftJoinAndSelect('form_field_submission.form_field', 'form_field')
        .leftJoinAndSelect('form_field.field', 'field')
        .leftJoinAndSelect('field.options', 'field_options')

        // SELECTS (Removed the redundant case_form_mapping selects)
        .select([
          'case',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
          'product_type.id',
          'product_type.name',
          'incident_categorization.id',
          'incident_categorization.name',
          'case_status.id',
          'case_status.name',
          'entity_hierarchy_mapping',
          'level_hierarchy.name',
          'level_hierarchy.level_hierarchy',
          'entity.name',
          'case_assignment',
          'assigned_user.first_name',
          'assigned_user.middle_name',
          'assigned_user.last_name',
          'assigned_group.name',
          // Removed case_form_type_mapping, case_form_mapping from selects
          'form_submission',
          'investigation_mapping',
          'notice_mapping',
          'form_field_submission',
          'form_field',
          'field',
          'field_options',
        ])

        // WHERE CLAUSES (Only standard filters)
        .where('case.deleted_at IS NULL')

        .orderBy('case.created_at', 'DESC');

      if (hasColumnIdConditions) {
        caseQueryBuilder.andWhere('entity_hierarchy_mapping.id IS NOT NULL');
      }
      console.log('reportConditions :' + reportConditions.length);
      if (reportConditions.length > 0) {
        applyReportConditions(caseQueryBuilder, 'case', reportConditions);
      }

      const [sql, parameters] = caseQueryBuilder.getQueryAndParameters();
      this.logger.log('--- RAW SQL QUERY DEBUG START ---');
      this.logger.log('Generated SQL:', sql);
      this.logger.log('SQL Parameters:', parameters);
      this.logger.log(
        `Filtering Form Type IDs: ${selectedFormTypeIds.join(', ')}, Form IDs: ${selectedFormIds.join(', ')}`,
      );
      this.logger.log('--- RAW SQL QUERY DEBUG END ---');

      const caseQueryResult = await caseQueryBuilder.getMany();
      this.logger.log(`Fetched ${caseQueryResult.length} cases for report.`);

      // --- 3. Data Formatting Logic (Unified & Fixed Lookup) ---
      // We revert to the initial logic that consolidated processing without the ModuleType switch.

      const allColumns = [
        ...caseDetails.map((cd) => ({ ...cd, type: 'case_detail' as const })),
        ...reportColumns.map((rc) => ({
          ...rc,
          type: 'report_column' as const,
        })),
      ].sort((a, b) => a.sequence_order - b.sequence_order);

      this.logger.log(`Total columns processed: ${allColumns.length}`);

      const formattedData = caseQueryResult.map((caseData) => {
        const row: Record<string, any> = {};
        row['Case ID'] = caseData.case_id;

        allColumns.forEach((column) => {
          let displayName: string | null = null;
          let columnValue: any = null;

          // 1. CASE DETAIL COLUMNS (System/Hierarchy Fields)
          if (column.type === 'case_detail') {
            if (column.column_id && !column.column_name) {
              const levelId = Number(column.column_id);
              const entityMappings = caseData.entity_hierarchy_mapping || [];
              const mapping = entityMappings.find(
                (m: any) =>
                  m.level_hierarchy?.level_hierarchy === levelId ||
                  m.level_hierarchy?.hierarchy_level === levelId ||
                  m.level_hierarchy?.id === levelId,
              );

              displayName =
                mapping?.level_hierarchy?.name || `level_${levelId}`;
              columnValue = mapping?.entity?.name ?? null;

              if (displayName.startsWith('level_')) {
                return;
              }
            } else if (column.column_name && !column.column_id) {
              displayName = this.getColumnDisplayName(column);
              const caseTable = caseData;

              switch (column.column_name) {
                case 'created_at':
                  columnValue = this.formatDateFriendly(caseTable.created_at);

                  break;
                case 'updated_at':
                  columnValue = this.formatDateFriendly(caseTable.updated_at);
                  break;
                case 'product_type_id':
                  columnValue = caseTable.product_type?.name ?? null;
                  break;
                case 'incident_categorization_id':
                  columnValue = caseTable.incident_categorization?.name ?? null;
                  break;
                case 'case_status_id':
                  columnValue = caseTable.case_status?.name ?? null;
                  break;
                case 'created_by':
                  columnValue = caseTable.created
                    ? `${caseTable.created.first_name || ''} ${caseTable.created.middle_name || ''} ${caseTable.created.last_name || ''}`.trim()
                    : null;
                  break;
                default:
                  columnValue = caseTable[column.column_name] ?? null;
                  break;
              }
            }

            if (displayName) {
              row[displayName] = columnValue;
            }
          }
          // --- 2. FORM FIELD COLUMNS (SIMPLIFIED & FINAL FIX) ---
          else if (column.type === 'report_column') {
            const targetFormFieldId = column.form_field.id;
            const fieldName = column.form_field.name || 'Unknown Field';
            let foundValue: any = null;

            // Iterate through ALL form submissions directly attached to the case (from the unified join)
            caseData.form_submission?.forEach((submission: any) => {
              // 1. Check if the submission's Form ID matches one of the selected report forms
              // This is a necessary double-check if the SQL joins are too broad
              if (selectedFormIds.includes(submission.form_id)) {
                // 2. Find the field submission for the required column
                const fieldSubmission = submission.form_field_submission?.find(
                  (fs: any) => fs.form_field_id === targetFormFieldId,
                );

                if (fieldSubmission) {
                  const field = fieldSubmission.form_field;
                  const fieldEntity = field?.field;
                  let value = fieldSubmission.rawValue ?? null;

                  // Dropdown/Lookup Handling (Fixes UUID output)
                  if (
                    fieldSubmission.selected_id?.length > 0 &&
                    fieldEntity?.options
                  ) {
                    const selectedOptionId = fieldSubmission.selected_id[0];
                    const opt = fieldEntity.options.find(
                      (o: any) => o.id === selectedOptionId,
                    );
                    value = opt?.name ?? `Unknown Option (${selectedOptionId})`;
                  }
                  // Fallback for non-raw value types
                  else if (value === null) {
                    value =
                      fieldSubmission.text_value ||
                      fieldSubmission.number_value ||
                      fieldSubmission.date_value ||
                      fieldSubmission.boolean_value;
                  }

                  // Date formatting
                  if (fieldEntity?.type === 'DATE' && value) {
                    value = this.formatDateFriendly(value);
                  }

                  foundValue = value; // Capture the final formatted value
                }
              }
            });

            // Final assignment
            row[fieldName] = foundValue;
          }
          //
        });

        return row;
      });

      // --- 4. Create Excel Workbook (No Change) ---

      const workbook = XLSX.utils.book_new();

      let worksheet;
      if (formattedData.length > 0) {
        worksheet = XLSX.utils.json_to_sheet(formattedData);
      } else {
        worksheet = XLSX.utils.json_to_sheet([]);
      }

      Object.keys(worksheet).forEach((cellRef) => {
        if (cellRef.startsWith('!')) return;

        const cell = worksheet[cellRef];

        if (cell?.v instanceof Date) {
          cell.t = 'd';
          cell.z = 'dd-mm-yyyy'; // REQUIRED FORMAT
        }
      });

      XLSX.utils.book_append_sheet(workbook, worksheet, 'Report Data');

      const excelBuffer = XLSX.write(workbook, {
        type: 'buffer',
        bookType: 'xlsx',
      });

      await queryRunner.commitTransaction();

      return {
        excelBuffer,
        report_data: report,
        formatted_data: formattedData,
        reportName: report.name,
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      this.logger.error('Error generating report', error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to generate report');
    } finally {
      await queryRunner.release();
    }
  }

  private applyReportConditions(
    queryBuilder: SelectQueryBuilder<CaseEntity>,
    caseAlias: string,
    conditions: any[], // Array of ReportConditionEntity objects
  ): void {
    if (!conditions || conditions.length === 0) return;

    this.logger.log(`Condition received: ${JSON.stringify(conditions)}`);

    let paramCounter = 1;

    for (const condition of conditions) {
      const paramName = `conditionVal${paramCounter++}`;
      let whereClause = '';

      //1 HIERARCHY FILTERS (column_id + values[])

      if (condition.column_id && !condition.column_name) {
        const hierarchyAlias = 'entity_hierarchy_mapping';

        const levelHierarchyId = Number(condition.column_id);

        // FIXED: use condition.values[0]
        const entityId =
          Array.isArray(condition.values) && condition.values.length > 0
            ? condition.values[0]
            : null;

        if (!entityId) {
          this.logger.error(
            `Hierarchy condition missing entityId. Condition = ${JSON.stringify(
              condition,
            )}`,
          );
          continue;
        }

        whereClause = `
        ${hierarchyAlias}.level_hierarchy_id = :levelHierarchyId
        AND ${hierarchyAlias}.entity_id = :entityId
      `;

        queryBuilder.andWhere(whereClause, {
          levelHierarchyId,
          entityId,
        });

        continue;
      }

      //2.CASE / SYSTEM FIELDS (column_name)
      if (condition.column_name) {
        let columnPath: string;

        switch (condition.column_name) {
          case 'created_at':
          case 'updated_at':
          case 'is_active':
            columnPath = `${caseAlias}.${condition.column_name}`;
            break;

          case 'case_status_id':
            columnPath = `case_status.id`;
            break;

          case 'created_by':
            columnPath = `created.id`;
            break;

          case 'product_type_id':
            columnPath = `product_type.id`;
            break;

          case 'incident_categorization_id':
            columnPath = `incident_categorization.id`;
            break;

          default:
            this.logger.error(
              `Unknown column_name in condition: ${condition.column_name}`,
            );
            continue;
        }

        // FIXED: System fields also use condition.values[]
        let value =
          Array.isArray(condition.values) && condition.values.length > 0
            ? condition.values[0]
            : condition.value;

        if (!value) {
          this.logger.error(
            `Missing value for system condition. Condition = ${JSON.stringify(
              condition,
            )}`,
          );
          continue;
        }

        switch (condition.operator) {
          case 'EQ':
            whereClause = `${columnPath} = :${paramName}`;
            break;

          case 'NE':
            whereClause = `${columnPath} != :${paramName}`;
            break;

          case 'GT':
            whereClause = `${columnPath} > :${paramName}`;
            break;

          case 'LT':
            whereClause = `${columnPath} < :${paramName}`;
            break;

          case 'CONTAINS':
            whereClause = `${columnPath} ILIKE :${paramName}`;
            value = `%${value}%`;
            break;

          default:
            this.logger.error(
              `Unknown operator in condition: ${condition.operator}`,
            );
            continue;
        }

        queryBuilder.andWhere(whereClause, { [paramName]: value });
        continue;
      }

      //3.FORM FIELD FILTERS (column_id refers to form_field.id)
      if (
        condition.column_id &&
        (condition.column_type === 'ENTITY_MAPPING') === false
      ) {
        const formFieldAlias = 'form_field_submission';

        const formFieldId = condition.column_id;
        let value =
          Array.isArray(condition.values) && condition.values.length > 0
            ? condition.values[0]
            : condition.value;

        if (!value) {
          this.logger.error(
            `Missing value for FORM FIELD condition: ${JSON.stringify(condition)}`,
          );
          continue;
        }

        //  SQL path depends on operator
        switch (condition.operator) {
          case 'EQUALS':
          case 'EQ':
            whereClause = `${formFieldAlias}.form_field_id = :formFieldId_${paramName}
                     AND ${formFieldAlias}.selected_id = :${paramName}`;
            break;

          case 'CONTAINS':
            whereClause = `${formFieldAlias}.form_field_id = :formFieldId_${paramName}
                     AND ${formFieldAlias}.rawValue ILIKE :${paramName}`;
            value = `%${value}%`;
            break;

          default:
            this.logger.error(
              `Unsupported FORM FIELD operator: ${condition.operator}`,
            );
            continue;
        }

        queryBuilder.andWhere(whereClause, {
          [`formFieldId_${paramName}`]: formFieldId,
          [paramName]: value,
        });

        continue;
      }
    }
  }

  // Assuming this is a method within your ReportService class

  private getColumnDisplayName(caseDetail: any): string {
    // Check if it's a Case/System column (identified by column_name and NOT column_id)
    if (caseDetail.column_name && !caseDetail.column_id) {
      const columnNameMap: Record<string, string> = {
        // Case Table and Simple Foreign Key Columns
        created_by: 'Created By',
        is_active: 'Internal Status',
        updated_at: 'Updated At',
        created_at: 'Created At',

        // Foreign Key Columns pointing to lookup tables (using IDs in DB, but names in report)
        case_status_id: 'Case Status',
        assigned_user_id: 'Assigned User',
        assigned_group_id: 'Department',
        incident_categorization_id: 'Incident Categorization',
        product_type_id: 'Product Type',
      };

      // Return the friendly name, or the technical name if the map doesn't contain it
      return columnNameMap[caseDetail.column_name] || caseDetail.column_name;
    }

    return 'Unknown Column';
  }

  //new
  private formatDateFriendly(
    dateValue: Date | string | null | undefined,
  ): Date | null {
    if (!dateValue) {
      return null;
    }

    const date = new Date(dateValue);

    if (isNaN(date.getTime())) {
      return null;
    }

    // IMPORTANT:
    // Return Date object, NOT string
    return date;
  }

  //
}
