import { HttpStatus, PipeTransform } from '@nestjs/common';
import { z } from 'zod';
import { AppException } from './app.exception';

export class ZodValidationPipe<T extends z.ZodType> implements PipeTransform {
  constructor(private readonly schema: T) {}

  transform(value: unknown): z.output<T> {
    const result = this.schema.safeParse(value);
    if (result.success) return result.data;
    throw new AppException(
      HttpStatus.BAD_REQUEST,
      'VALIDATION_ERROR',
      'The request contains invalid data.',
      result.error.issues.map(({ path, message }) => ({ path: path.join('.'), message })),
    );
  }
}
