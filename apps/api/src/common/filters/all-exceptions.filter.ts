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

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let errors: { field: string; message: string }[] | undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const res = exception.getResponse();
      if (typeof res === 'string') {
        message = res;
      } else if (typeof res === 'object' && res !== null) {
        const resObj = res as Record<string, unknown>;
        message = (resObj['message'] as string) ?? message;
        if (Array.isArray(resObj['message'])) {
          errors = (resObj['message'] as string[]).map((m) => ({
            field: 'unknown',
            message: m,
          }));
          message = 'Validation failed';
        }
      }
    } else if (exception instanceof Error) {
      // Mongoose duplicate key
      const err = exception as Error & { code?: number; keyValue?: Record<string, unknown> };
      if (err.code === 11000) {
        status = HttpStatus.CONFLICT;
        const field = err.keyValue ? Object.keys(err.keyValue).join(', ') : 'field';
        message = `Duplicate value for: ${field}`;
      } else {
        this.logger.error(`Unhandled error: ${exception.message}`, exception.stack);
      }
    }

    response.status(status).json({
      success: false,
      message,
      ...(errors && { errors }),
      timestamp: new Date().toISOString(),
      path: request.url,
    });
  }
}
