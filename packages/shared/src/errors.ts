export const ERROR_CODES = [
  'VALIDATION_ERROR',
  'IDENTITY_REQUIRED',
  'NOT_FOUND',
  'STATION_NOT_FOUND',
  'RESERVATION_NOT_FOUND',
  'RESERVATION_IN_PAST',
  'RESERVATION_CONFLICT',
  'RESERVATION_ALREADY_CANCELLED',
  'RESERVATION_ENDED',
  'INSUFFICIENT_FORECAST',
  'ENERGY_API_UNAVAILABLE',
  'ENERGY_API_INVALID_RESPONSE',
  'DATABASE_UNAVAILABLE',
  'INTERNAL_ERROR',
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

export interface ApiErrorBody {
  error: { code: ErrorCode; message: string; details?: unknown };
}

export interface ApiSuccessBody<T> {
  data: T;
}
