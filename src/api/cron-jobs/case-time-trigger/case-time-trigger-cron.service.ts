import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { TimeTriggerCronHelperService } from 'src/api/case-management-workspace/case-rules/case-workflow-rules-processor/services/time-trigger/time-trigger-cron-helper.service';

@Injectable()
export class CaseTimeTriggerCronService {
  private readonly logger = new Logger(CaseTimeTriggerCronService.name);

  constructor(
    private readonly timeTriggerCronHelperService: TimeTriggerCronHelperService,
  ) {}

  // @Cron('0 * * * * *')
  // async handleTimeTrigger() {
  //   this.logger.log(`[CRON] Time Triggered at ${new Date().toISOString()}`);
  //   await this.timeTriggerCronHelperService.handleTimeTriggerCronHelper();
  // }
}
