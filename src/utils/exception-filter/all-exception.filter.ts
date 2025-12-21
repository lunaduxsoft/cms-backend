import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const { request, response } = this.getContext(host);
    const { status, error, message, code } =
      this.extractErrorDetails(exception);

    this.logger.error(
      `Error ${status} [${request.method}] ${request.url}: ${message} (Code: ${code})`,
      exception instanceof Error ? exception.stack : 'No stack trace available',
    );

    response.status(status).json({
      statusCode: status,
      error,
      message,
      code,
      timestamp: new Date().toISOString(),
      path: request.url,
    });
  }

  // Extracts HTTP context from the host.

  private getContext(host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    return {
      request: ctx.getRequest<Request>(),
      response: ctx.getResponse<Response>(),
    };
  }

  // Extracts error details from the exception.
  //pratham
  private extractErrorDetails(exception: unknown) {
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const errorResponse = exception.getResponse();

      if (typeof errorResponse === 'object' && errorResponse !== null) {
        const { message, code, ...rest } = errorResponse as any;

        return {
          status,
          error: exception.name,
          // flatten message if array
          message: Array.isArray(message)
            ? message.join(', ')
            : message || 'An error occurred',
          code: code || 'UNKNOWN_ERROR',
          ...rest, // spread any other custom fields
        };
      } else {
        // errorResponse is a string or something else
        return {
          status,
          error: exception.name,
          message: errorResponse || 'An error occurred',
          code: 'UNKNOWN_ERROR',
        };
      }
    }

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      error: 'Internal Server Error',
      message: 'Something went wrong. Please try again later.',
      code: 'INTERNAL_SERVER_ERROR',
    };
  }
}
