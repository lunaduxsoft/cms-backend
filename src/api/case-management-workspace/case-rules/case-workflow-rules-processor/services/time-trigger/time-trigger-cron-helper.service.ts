import { Injectable, Logger } from '@nestjs/common';
import { CaseTimeTriggerRulesProcessorService } from './case-time-trigger-rules-processor.service';
import { TenantConnectionService } from 'src/api/multi-tenancy/tenant-connection.service';
import { DataSource } from 'typeorm';
import { TatBreachCheckerService } from './tat-breach-checker.service';
import { logError } from 'src/utils/helper-functions/error-logger.util';

@Injectable()
export class TimeTriggerCronHelperService {
  private readonly logger = new Logger(TimeTriggerCronHelperService.name);

  constructor(
    private readonly tenantConnectionService: TenantConnectionService,
    private readonly caseTimeTriggerRulesProcessor: CaseTimeTriggerRulesProcessorService,
    private readonly tatBreachCheckerService: TatBreachCheckerService,
  ) {}
  async discoverSchemas(): Promise<string[]> {
    // const result = ['hexa', 'rblfinserve', 'iifl', 'abcl'];
    const result = ['abcl'];

    return result;
  }

  async handleTimeTriggerCronHelper() {
    this.logger.log('Starting Time Trigger Cron Job');
    const schemas = await this.discoverSchemas();

    for (const schema of schemas) {
      let tenantDataSource: DataSource;

      try {
        this.logger.log(`Processing schema: ${schema}`);

        tenantDataSource =
          await this.tenantConnectionService.getTenantConnection(schema);
      } catch (error) {
        logError(`Failed to process schema: ${schema}`, this.logger, error);
      }

      const results = await Promise.allSettled([
        this.caseTimeTriggerRulesProcessor.processCaseTimeTriggerRules(
          tenantDataSource,
        ),
        this.tatBreachCheckerService.checkAndUpdateTatBreaches(
          tenantDataSource,
        ),
      ]);

      results.forEach((result, index) => {
        if (result.status === 'rejected') {
          const taskName =
            index === 0
              ? 'Processing Time Trigger Rules'
              : 'Checking and Updating Tat Breaches';
          logError(`Error ${taskName}`, this.logger, result.reason);
        }
      });
    }
    this.logger.log('Time Trigger Cron Job completed');
  }
}
