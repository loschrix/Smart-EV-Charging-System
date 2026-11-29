import { HttpException } from '@nestjs/common';
import type { ErrorCode } from '@clearcharge/shared';

/** An expected failure with a stable code the frontend can translate. */
export class AppException extends HttpException {
  constructor(
    status: number,
    readonly code: ErrorCode,
    message: string,
    readonly details?: unknown,
  ) {
    super(message, status);
  }
}
