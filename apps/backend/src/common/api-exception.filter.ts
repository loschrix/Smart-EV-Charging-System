import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { ApiErrorBody, ErrorCode } from '@clearcharge/shared';
import type { Response } from 'express';
import { AppException } from './app.exception';

const DATABASE_DOWN_CODES = new Set(['P1001', 'P1002', 'P1008', 'P1017', 'ECONNREFUSED']);

const codeForStatus = (status: number): ErrorCode => {
  if (status === HttpStatus.NOT_FOUND) return 'NOT_FOUND';
  return status < 500 ? 'VALIDATION_ERROR' : 'INTERNAL_ERROR';
};

const isDatabaseDown = (exception: unknown): boolean =>
  exception instanceof Error &&
  'code' in exception &&
  typeof exception.code === 'string' &&
  DATABASE_DOWN_CODES.has(exception.code);

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const { status, body } = this.toResponse(exception);
    if (status >= 500) {
      this.logger.error(
        exception instanceof Error ? (exception.stack ?? exception.message) : String(exception),
      );
    }
    host.switchToHttp().getResponse<Response>().status(status).json(body);
  }

  private toResponse(exception: unknown): { status: number; body: ApiErrorBody } {
    if (exception instanceof AppException) {
      const { code, message, details } = exception;
      return { status: exception.getStatus(), body: { error: { code, message, details } } };
    }
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      return {
        status,
        body: { error: { code: codeForStatus(status), message: exception.message } },
      };
    }
    if (isDatabaseDown(exception)) {
      return {
        status: HttpStatus.SERVICE_UNAVAILABLE,
        body: {
          error: { code: 'DATABASE_UNAVAILABLE', message: 'The database is not reachable.' },
        },
      };
    }
    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      body: { error: { code: 'INTERNAL_ERROR', message: 'Unexpected server error.' } },
    };
  }
}
