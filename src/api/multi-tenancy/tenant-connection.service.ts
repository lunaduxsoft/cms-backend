import {
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { getConfig } from 'src/infra/database/config/database-config';
import { DataSource } from 'typeorm';

@Injectable()
export class TenantConnectionService {
  private readonly logger = new Logger(TenantConnectionService.name);
  private tenantConnections: Map<string, DataSource> = new Map();
  private tenantCleanupTimers: Map<string, NodeJS.Timeout> = new Map();
  // private tenantConnectionPromises: Map<string, Promise<DataSource>> =
  //   new Map();

  constructor(@InjectDataSource() private readonly dbDataSource: DataSource) {}

  async getTenantConnection(tenantSchema: string): Promise<DataSource> {
    // Return existing connection if already established
    if (this.tenantConnections.has(tenantSchema)) {
      return this.tenantConnections.get(tenantSchema);
    }

    // if (this.tenantConnectionPromises.has(tenantSchema)) {
    //   return this.tenantConnectionPromises.get(tenantSchema);
    // }

    const schemaExists = await this.doesSchemaExist(tenantSchema);
    if (!schemaExists) {
      throw new NotFoundException(`Schema '${tenantSchema}' does not exist.`);
    }

    // const connectionPromise = (async () => {
    //   try {
    //     const connection = await this.createTenantConnection(tenantSchema);
    //     this.tenantConnections.set(tenantSchema, connection);
    //     return connection;
    //   } finally {
    //     this.tenantConnectionPromises.delete(tenantSchema);
    //   }
    // })();

    // this.tenantConnectionPromises.set(tenantSchema, connectionPromise);
    // return connectionPromise;

    return this.createTenantConnection(tenantSchema);
  }

  async createConnectionWithoutSchemaCheck(
    tenantSchema: string,
  ): Promise<DataSource> {
    return this.createTenantConnection(tenantSchema);
  }

  public async doesSchemaExist(tenantSchema: string): Promise<boolean> {
    const result = await this.dbDataSource.query(
      `SELECT schema_name FROM information_schema.schemata WHERE schema_name = $1`,
      [tenantSchema],
    );
    return result.length > 0;
  }

  async createTenantConnection(tenantSchema: string): Promise<DataSource> {
    const baseConfig = getConfig();

    try {
      const tenantDataSource = new DataSource({
        ...baseConfig,
        schema: tenantSchema,
        name: tenantSchema,
      });

      await tenantDataSource.initialize();
      await tenantDataSource.query(`SET search_path TO ${tenantSchema}`);

      this.tenantConnections.set(tenantSchema, tenantDataSource);
      this.resetTenantCleanupTimer(tenantSchema);

      this.logger.log(`Created new connection for schema: ${tenantSchema}`);

      return tenantDataSource;
    } catch (error) {
      this.logger.error(
        `Error establishing connection for schema ${tenantSchema}:`,
        error,
      );
      throw new InternalServerErrorException(
        'Failed to connect to tenant schema',
      );
    }
  }

  private resetTenantCleanupTimer(schemName: string) {
    if (this.tenantCleanupTimers.has(schemName)) {
      clearTimeout(this.tenantCleanupTimers.get(schemName));
    }

    // Close the connection if inactive for 10 minutes
    const timeout = setTimeout(
      () => {
        this.closeTenantConnection(schemName);
      },
      10 * 60 * 1000,
    );

    this.tenantCleanupTimers.set(schemName, timeout);
  }

  async closeTenantConnection(schemName: string): Promise<void> {
    if (this.tenantConnections.has(schemName)) {
      const connection = this.tenantConnections.get(schemName);
      await connection.destroy(); // Closes the connection
      this.tenantConnections.delete(schemName);
      this.logger.log(`Closed tenant connection for ${schemName}`);
    }
  }
}
