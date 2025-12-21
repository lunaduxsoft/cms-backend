import { Injectable, Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { SeederService } from 'src/seeder/seeder.service';
import { CustomExceptions } from 'src/common/exceptions/custom-exception';
import { SchemaService } from './schema.service';
import { logError } from 'src/utils/helper-functions/error-logger.util';

export interface TenantSetupStep {
  name: string;
  execute(dataSource: DataSource): Promise<void>;
  rollback?(dataSource: DataSource, tenantSchema: string): Promise<void>;
}

@Injectable()
export class TenantSetupPipeline {
  private readonly logger = new Logger(TenantSetupPipeline.name);

  constructor(private readonly schemaService: SchemaService) {}
  private readonly steps: TenantSetupStep[] = [
    {
      name: 'migrations',
      execute: async (dataSource: DataSource) => {
        if (!dataSource.isInitialized) await dataSource.initialize();
        await dataSource.runMigrations();
      },
      rollback: async (dataSource: DataSource, tenantSchema: string) => {
        await this.schemaService.dropSchema(tenantSchema);
      },
    },
    {
      name: 'seeding',
      execute: async (dataSource: DataSource) => {
        await new SeederService(dataSource).seedData();
      },
    },
  ];

  async execute(dataSource: DataSource, tenantSchema: string): Promise<void> {
    for (const step of this.steps) {
      try {
        await step.execute(dataSource);
        this.logger.log(`Step '${step.name}' executed successfully`);
      } catch (error) {
        logError(`Failed at step ${step.name}: `, this.logger, error);
        // await this.rollbackSteps(dataSource, tenantSchema, step.name);
        throw new CustomExceptions.TenantSetupException(step.name);
      }
    }
  }

  // private async rollbackSteps(
  //   dataSource: DataSource,
  //   tenantSchema: string,
  //   failedStep: string,
  // ): Promise<void> {
  //   for (const step of this.steps.reverse()) {
  //     if (step.name === failedStep && step.rollback) {
  //       await step.rollback(dataSource, tenantSchema);
  //       this.logger.warn(`Rollback executed for step '${step.name}'`);
  //     }
  //   }
  // }
}
