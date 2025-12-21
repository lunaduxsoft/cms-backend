import { OnEvent } from '@nestjs/event-emitter';
import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { RequestSubmissionEvent } from '../events/request-submission.event';
import { RequestSubmissionRulesProcessorService } from 'src/api/request-management-workspace/request-workflow/request-workflow-rules-processor/services/request-submission-rules-processor.service';

@Injectable()
export class RequestSubmissionListener {
  private readonly logger = new Logger(RequestSubmissionListener.name);

  constructor(
    private readonly requestSubmissionRulesProcessorService: RequestSubmissionRulesProcessorService,
  ) {}

  @OnEvent('request.submitted', { async: true })
  async handleCaseCreated(event: RequestSubmissionEvent) {
    try {
      await this.requestSubmissionRulesProcessorService.processRequestSubmission(
        event.tenantConnection,
        event.requestId,
      );
    } catch (error) {
      logError('Error triggering request submission event', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to trigger request submission event',
          );
    }
  }
}
