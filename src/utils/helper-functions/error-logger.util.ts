import { HttpException, Logger } from '@nestjs/common';

// export function logError(
//   errorMessage: string,
//   logger: Logger,
//   error: any,
// ): void {
//   if (error instanceof Error) {
//     logger.error(`${errorMessage} : ${error.message}, Stack: ${error.stack}`);
//   } else if (Array.isArray(error)) {
//     logger.error(`${errorMessage}: ${JSON.stringify(error, null, 2)}`);
//   } else if (typeof error === 'object') {
//     logger.error(`${errorMessage}: ${JSON.stringify(error, null, 2)}`);
//   } else {
//     logger.error(`${errorMessage} : ${JSON.stringify(error)}`);
//   }
// }

export function logError(
  errorMessage: string,
  logger: Logger,
  error: any,
): void {
  let details: string;

  // Handle NestJS HttpException types (including BadRequestException)
  if (error instanceof HttpException && error.getResponse) {
    const res = error.getResponse();
    const status = error.getStatus?.() ?? 'N/A';
    const responseDetails =
      typeof res === 'object' ? JSON.stringify(res) : String(res);
    details = `${error.name} (Status: ${status}) - ${responseDetails}`;
  }
  // Handle standard JS Errors
  else if (error instanceof Error) {
    details = `${error.name} - ${error.message}`;
  }
  // Handle unknown error structures (e.g., plain string, object)
  else {
    details = typeof error === 'object' ? JSON.stringify(error) : String(error);
  }

  logger.error(`${errorMessage} : ${details}, Stack: ${error?.stack ?? 'N/A'}`);
}
