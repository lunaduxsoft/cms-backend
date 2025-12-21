import { Injectable, Logger } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { CustomExceptions } from 'src/common/exceptions/custom-exception';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { DataSource, QueryRunner } from 'typeorm';

@Injectable()
export class SchemaService {
  private readonly logger = new Logger(SchemaService.name);

  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async createSchema(tenantSchema: string): Promise<void> {
    const queryRunner: QueryRunner = this.dataSource.createQueryRunner();
    try {
      await queryRunner.connect();
      await queryRunner.startTransaction();
      await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS "${tenantSchema}"`);
      await queryRunner.query(`
    CREATE SEQUENCE IF NOT EXISTS "${tenantSchema}".case_id_sequence START 1000;
  `);
      await queryRunner.query(`
    CREATE SEQUENCE IF NOT EXISTS "${tenantSchema}".request_id_sequence START 1000;
  `);
      await queryRunner.commitTransaction();
      this.logger.log(`Schema '${tenantSchema}' created successfully.`);
    } catch (error) {
      await queryRunner.rollbackTransaction();
      this.logger.error(
        `Error creating schema '${tenantSchema}'`,
        this.logger,
        error,
      );

      throw new CustomExceptions.SchemaCreationException(tenantSchema);
    } finally {
      await queryRunner.release();
    }
  }

  async dropSchema(tenantSchema: string): Promise<void> {
    const queryRunner: QueryRunner = this.dataSource.createQueryRunner();
    try {
      await queryRunner.connect();
      await queryRunner.query(
        `DROP SCHEMA IF EXISTS "${tenantSchema}" CASCADE`,
      );
      this.logger.warn(`Schema '${tenantSchema}' dropped`);
    } catch (error) {
      logError(`Error dropping schema '${tenantSchema}'`, this.logger, error);
      throw new CustomExceptions.SchemaDeletionException(tenantSchema);
    } finally {
      await queryRunner.release();
    }
  }
}
