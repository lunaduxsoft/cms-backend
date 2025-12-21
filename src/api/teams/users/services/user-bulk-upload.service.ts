import { InjectQueue } from '@nestjs/bullmq';
import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { Queue } from 'bullmq';
import { BulkUploadAuditLogService } from 'src/api/bulk-upload-audit/bulk-upload-audit-log/bulk-upload-audit-log.service';
import { CountryEntity } from 'src/api/masters/country/entities/country.entity';
import { RoleEntity } from 'src/api/teams/role/entities/role.entity';
import { TimezoneEntity } from 'src/api/masters/timezone/entities/timezone.entity';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { ExcelRowAuditLogErrorDto } from 'src/common/dto/validated-excel-result.dto';
import {
  UserType,
  BulkUploadEntityType,
  BulkUploadActionType,
} from 'src/constants/enums/system.enums';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { DataSource, In } from 'typeorm';
import { MinimalUserDto } from '../dto/minimal-user.dto';
import { UserBulkUploadRowDto } from '../dto/user-bulk-upload.dto';
import { UserEntity } from '../entities/user.entity';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { Workbook } from 'exceljs';
import { BulkUploadSummaryLogService } from 'src/api/bulk-upload-audit/bulk-upload-summary-log/bulk-upload-summary-log.service';
import { Uuid } from 'src/common/types/common.type';
import { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';

@Injectable()
export class UserBulkUploadService {
  private readonly logger = new Logger(UserBulkUploadService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    @InjectQueue('bulk-upload-user')
    private readonly userBulkUploadQueue: Queue,
    private readonly bulkUploadAuditLogService: BulkUploadAuditLogService,
    private readonly bulkUploadSummaryLogService: BulkUploadSummaryLogService,
  ) {}

  async bulkUploadUser(
    tenantConnection: DataSource,
    validRows: UserBulkUploadRowDto[],
    invalidRows: ExcelRowAuditLogErrorDto[],
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const auditSummaryId =
        await this.bulkUploadSummaryLogService.createSummaryLog(
          tenantConnection,
          {
            entity_type: BulkUploadEntityType.USER,
            total: validRows.length + invalidRows.length,
            success: validRows.length,
            failed: invalidRows.length,
          },
          user.id,
        );

      if (invalidRows.length) {
        await this.bulkUploadAuditLogService.log(
          tenantConnection,
          invalidRows,
          user,
          auditSummaryId,
        );
      }

      if (validRows.length === 0) {
        throw new BadRequestException('No Valid Rows. Please check logs.');
      }

      const tenantSchema = (
        tenantConnection.options as PostgresConnectionOptions
      ).schema;

      await this.userBulkUploadQueue.add('bulk-upload-user', {
        tenantSchema,
        rows: validRows,
        user,
        auditSummaryId,
      });

      return {
        message: 'Bulk upload initiated.',
        data: {
          'Total Rows': validRows.length + invalidRows.length,
          'Valid Rows': validRows.length,
          'Invalid Rows': invalidRows.length,
        },
      };
    } catch (error) {
      logError('Failed to queue bulk user upload.', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to queue bulk upload. Please try again later.',
          );
    }
  }

  async processBulkUserRows(
    tenantConnection: DataSource,
    rows: UserBulkUploadRowDto[],
    user: MinimalUserDto,
    auditSummaryId: Uuid,
  ): Promise<void> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    const failedAuditLogs: ExcelRowAuditLogErrorDto[] = [];

    try {
      const userRepository = queryRunner.manager.getRepository(UserEntity);
      const countryRepository =
        queryRunner.manager.getRepository(CountryEntity);
      const timezoneRepository =
        queryRunner.manager.getRepository(TimezoneEntity);
      const roleRepository = queryRunner.manager.getRepository(RoleEntity);

      const rowTasks = rows.map(async (row) => {
        const rowErrors: string[] = [];

        const {
          action_type,
          user_type,
          roles,
          country,
          timezone,
          reporting_manager,
          rowNumber,
          ...rest
        } = row;

        const [firstName, lastName] =
          this.extractFirstAndLastName(reporting_manager);
        const { name, region } = this.extractTimezoneParts(timezone);

        try {
          const [countryEntity, timezoneEntity, managerEntity, roleEntities] =
            await Promise.all([
              countryRepository.findOne({
                where: { name: country },
                select: ['id'],
              }),
              timezoneRepository.findOne({
                where: { name, region },
                select: ['id'],
              }),

              userRepository
                .createQueryBuilder('user')
                .select(['user.id'])
                .where('LOWER(user.first_name) = LOWER(:firstName)', {
                  firstName,
                })
                .andWhere('LOWER(user.last_name) = LOWER(:lastName)', {
                  lastName,
                })
                .getOne(),

              roleRepository.find({
                where: { name: In(Array.isArray(roles) ? roles : [roles]) },
                select: ['id'],
              }),
            ]);

          if (!countryEntity) rowErrors.push(`Invalid country: "${country}"`);
          if (!timezoneEntity)
            rowErrors.push(`Invalid timezone: "${timezone}"`);
          if (!roleEntities || roleEntities.length === 0)
            rowErrors.push(`Invalid roles: "${roles}"`);
          if (!Object.values(UserType).includes(user_type as UserType)) {
            rowErrors.push(`Invalid user type: "${user_type}"`);
          }
          if (!managerEntity) {
            rowErrors.push(`Invalid reporting manager: "${reporting_manager}"`);
          }

          if (rowErrors.length > 0) {
            failedAuditLogs.push({
              entityType: BulkUploadEntityType.USER,
              rowNumber: rowNumber,
              // rowData: row,
              errorMessage: rowErrors.join(', '),
            });
            return;
          }

          const userPayload = {
            ...rest,
            user_type: user_type as UserType,
            country: { id: countryEntity.id },
            timezone: { id: timezoneEntity.id },
            reporting_manager: { id: managerEntity.id },
            roles: roleEntities,
          };

          const existing = await userRepository.findOne({
            where: {
              first_name: rest.first_name,
              middle_name: rest.middle_name,
              last_name: rest.last_name,
            },
            select: ['id'],
          });

          if (action_type === 'CREATE') {
            if (existing) {
              failedAuditLogs.push({
                entityType: BulkUploadEntityType.USER,
                rowNumber: rowNumber, // +2 if header starts from row 1
                // rowData: row,
                errorMessage: `User with name : "${rest.first_name + ' ' + rest.last_name}" already exists.`,
              });
              return;
            }

            await userRepository.insert({
              ...userPayload,
              created: { id: user.id },
            });
          } else if (action_type === 'UPDATE') {
            if (!existing) {
              failedAuditLogs.push({
                entityType: BulkUploadEntityType.USER,
                rowNumber: rowNumber,
                // rowData: row,
                errorMessage: `User with name : "${rest.first_name + ' ' + rest.last_name}" already exists.`,
              });
              return;
            }
            await userRepository.update(
              { employee_id: rest.employee_id },
              { ...rest, updated: { id: user.id } },
            );
          } else {
            failedAuditLogs.push({
              entityType: BulkUploadEntityType.USER,
              rowNumber: rowNumber,
              // rowData: row,
              errorMessage: `Invalid action type "${action_type}".`,
            });
          }
        } catch (error) {
          failedAuditLogs.push({
            entityType: BulkUploadEntityType.USER,
            rowNumber: rowNumber || -1,
            // rowData: row,
            errorMessage: error.message || 'Unknown error',
          });
        }
      });

      await Promise.all(rowTasks);

      await queryRunner.commitTransaction();
      if (failedAuditLogs.length > 0) {
        await this.bulkUploadAuditLogService.log(
          tenantConnection,
          failedAuditLogs,
          user,
          auditSummaryId,
        );
      }
    } catch (error) {
      await queryRunner.rollbackTransaction();
      if (failedAuditLogs.length > 0) {
        await this.bulkUploadAuditLogService.log(
          tenantConnection,
          failedAuditLogs,
          user,
          auditSummaryId,
        );
      }
      logError('Bulk role upsert from queue failed', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Bulk operation failed');
    } finally {
      await queryRunner.release();
    }
  }

  extractFirstAndLastName = (fullName: string): [string, string] => {
    const nameParts = fullName.trim().split(/\s+/);
    const firstName = nameParts[0];
    const lastName = nameParts.length > 1 ? nameParts.slice(1).join(' ') : '';
    return [firstName, lastName];
  };

  extractTimezoneParts(display: string): { name: string; region: string } {
    const [name, region] = display.split(' – ').map((s) => s.trim());
    return { name, region };
  }

  async generateUserTemplate(tenantConnection: DataSource): Promise<Buffer> {
    try {
      const [roles, countries, timezones, reportingManagers] =
        await Promise.all([
          this.repositoryProvider
            .getRepository(tenantConnection, RoleEntity)
            .createQueryBuilder('role')
            .select('role.name')
            .getMany(),

          this.repositoryProvider
            .getRepository(tenantConnection, CountryEntity)
            .createQueryBuilder('country')
            .select('country.name')
            .getMany(),

          this.repositoryProvider
            .getRepository(tenantConnection, TimezoneEntity)
            .createQueryBuilder('timezone')
            .select([
              `CONCAT(timezone.name, ' – ', timezone.region) AS "timezoneName"`,
            ])
            .getRawMany<{ timezoneName: string }>(),

          this.repositoryProvider
            .getRepository(tenantConnection, UserEntity)
            .createQueryBuilder('user')
            .select([
              `CONCAT(user.first_name, ' ', COALESCE(user.middle_name, ''), ' ', user.last_name) AS "fullName"`,
            ])
            .getRawMany<{ fullName: string }>(),
        ]);

      if (
        !roles.length ||
        !countries.length ||
        !timezones.length ||
        !reportingManagers.length
      ) {
        throw new InternalServerErrorException(
          'One or more master lists (roles, countries, timezones, managers) came back empty.',
        );
      }

      const workbook = new Workbook();
      const sheet = workbook.addWorksheet('User Bulk Upload Template');
      const dropdownSheet = workbook.addWorksheet('DropdownData', {
        state: 'hidden',
      });

      const columns = [
        'Employee ID',
        'Reference ID',
        'First Name',
        'Middle Name',
        'Last Name',
        'Email',
        'Mobile Number',
        'Designation',
        'User Type',
        'Reporting Manager',
        'Country',
        'Timezone',
        'Roles',
        'Action Type',
      ];

      const requiredColumns = new Set([
        'First Name',
        'Last Name',
        'Email',
        'Designation',
        'User Type',
        'Country',
        'Timezone',
        'Roles',
        'Action Type',
      ]);

      const headerRow = sheet.addRow(columns);
      headerRow.eachCell((cell) => {
        const isRequired = requiredColumns.has(String(cell.value));
        cell.font = {
          bold: true,
          color: isRequired ? { argb: 'FFFF0000' } : { argb: 'FF000000' },
        };
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFF0F0F0' },
        };
        cell.border = {
          top: { style: 'thin' },
          bottom: { style: 'thin' },
          left: { style: 'thin' },
          right: { style: 'thin' },
        };
      });

      const fillDropdown = (values: string[], col: string) => {
        values.forEach(
          (v, i) => (dropdownSheet.getCell(`${col}${i + 2}`).value = v),
        );
      };
      ['A', 'B', 'C', 'D', 'E', 'F'].forEach(
        (c, i) =>
          (dropdownSheet.getCell(`${c}1`).value = [
            'UserType',
            'ActionType',
            'Country',
            'Timezone',
            'Roles',
            'ReportingManager',
          ][i]),
      );
      fillDropdown(Object.values(UserType), 'A');
      fillDropdown(Object.values(BulkUploadActionType), 'B');
      fillDropdown(
        countries.map((c) => c.name),
        'C',
      );
      fillDropdown(
        timezones.map((t) => t.timezoneName),
        'D',
      );
      fillDropdown(
        roles.map((r) => r.name),
        'E',
      );
      fillDropdown(
        reportingManagers.map((u) => u.fullName.trim()),
        'F',
      );
      const dropdownCols: Record<string, string> = {
        'User Type': 'A',
        'Action Type': 'B',
        Country: 'C',
        Timezone: 'D',
        Roles: 'E',
        'Reporting Manager': 'F',
      };

      const rowStart = 2,
        rowEnd = 100;
      columns.forEach((colName, idx) => {
        const dc = dropdownCols[colName];
        if (!dc) return;
        const length = {
          'User Type': Object.values(UserType).length,
          'Action Type': Object.values(BulkUploadActionType).length,
          Country: countries.length,
          Timezone: timezones.length,
          Roles: roles.length,
          'Reporting Manager': reportingManagers.length,
        }[colName];
        const range = `'DropdownData'!$${dc}$2:$${dc}$${length + 1}`;
        for (let r = rowStart; r <= rowEnd; r++) {
          sheet.getCell(r, idx + 1).dataValidation = {
            type: 'list',
            allowBlank: !requiredColumns.has(colName),
            formulae: [range],
            showErrorMessage: true,
            error: `Invalid ${colName}, select from dropdown.`,
          };
        }
      });

      sheet.columns.forEach((col) => {
        col.width = 20;
      });
      sheet.views = [{ state: 'frozen', ySplit: 1 }];

      const buffer = await workbook.xlsx.writeBuffer();
      return Buffer.from(buffer);
    } catch (error) {
      logError(
        'Error while downloading bulk user upload template',
        this.logger,
        error,
      );
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to download bulk user upload template',
          );
    }
  }
}
