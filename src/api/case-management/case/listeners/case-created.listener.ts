import { OnEvent } from '@nestjs/event-emitter';
import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { CaseCreatedEvent } from '../events/case-created.event';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { CaseCreationRulesProcessorService } from 'src/api/case-management-workspace/case-rules/case-workflow-rules-processor/services/case-creation-rules-processor.service';

@Injectable()
export class CaseCreatedListener {
  private readonly logger = new Logger(CaseCreatedListener.name);

  constructor(
    private readonly caseCreationRulesProcessorService: CaseCreationRulesProcessorService,
  ) {}

  @OnEvent('case.created', { async: true })
  async handleCaseCreated(event: CaseCreatedEvent) {
    try {
      await this.caseCreationRulesProcessorService.processCaseCreation(
        event.tenantConnection,
        event.caseId,
        event.caseData,
      );
    } catch (error) {
      logError('Error triggering case creation event', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to trigger case creation event',
          );
    }
  }
}
