import { OnEvent } from '@nestjs/event-emitter';
import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { CaseUpdatedEvent } from '../events/case-updated.event';
import { CaseUpdationRulesProcessorService } from 'src/api/case-management-workspace/case-rules/case-workflow-rules-processor/services/case-updation-rules-processor.service';

@Injectable()
export class CaseUpdatedListener {
  private readonly logger = new Logger(CaseUpdatedListener.name);

  constructor(
    private readonly caseUpdationRulesProcessorService: CaseUpdationRulesProcessorService,
  ) {}

  @OnEvent('case.updated', { async: true })
  async handleCaseUpdated(event: CaseUpdatedEvent) {
    try {
      await this.caseUpdationRulesProcessorService.processCaseUpdation(
        event.tenantConnection,
        event.caseId,
      );
    } catch (error) {
      logError('Error triggering case updated event', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to trigger case updated event',
          );
    }
  }
}
