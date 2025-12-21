import { OnEvent } from '@nestjs/event-emitter';
import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { RequestUpdatedEvent } from '../events/request-updated.event';
import { RequestUpdationRulesProcessorService } from 'src/api/request-management-workspace/request-workflow/request-workflow-rules-processor/services/request-updation-rules-processor.service';

@Injectable()
export class RequestUpdatedListener {
  private readonly logger = new Logger(RequestUpdatedListener.name);

  constructor(
    private readonly requestUpdationRulesProcessorService: RequestUpdationRulesProcessorService,
  ) {}

  @OnEvent('request.updated', { async: true })
  async handleCaseUpdated(event: RequestUpdatedEvent) {
    try {
      await this.requestUpdationRulesProcessorService.processRequestUpdation(
        event.tenantConnection,
        event.requestId,
      );
    } catch (error) {
      logError('Error triggering request updated event', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to trigger request updated event',
          );
    }
  }
}
