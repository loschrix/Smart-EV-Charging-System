import {
  type ApiErrorBody,
  type ApiSuccessBody,
  type BestWindow,
  type ChargingStation,
  type CreateReservation,
  type EnergyMix,
  type ErrorCode,
  type OccupiedSlot,
  type Reservation,
  USER_ID_HEADER,
} from '@clearcharge/shared';
import { getUserId } from './identity';

const BASE_URL = `${import.meta.env.VITE_API_URL ?? ''}/api`;

export type ApiErrorCode = ErrorCode | 'NETWORK_ERROR';

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number;

  constructor(code: ApiErrorCode, status: number, message: string) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      ...init,
      headers: { 'content-type': 'application/json', [USER_ID_HEADER]: getUserId() },
    });
  } catch {
    throw new ApiError('NETWORK_ERROR', 0, 'The server is not reachable.');
  }

  // A proxy or a sleeping host can answer with HTML instead of our envelope.
  const body: unknown = await response.json().catch(() => null);
  if (response.ok && body !== null) return (body as ApiSuccessBody<T>).data;

  const error = (body as Partial<ApiErrorBody> | null)?.error;
  throw new ApiError(
    error?.code ?? 'NETWORK_ERROR',
    response.status,
    error?.message ?? `Unexpected response ${response.status}`,
  );
}

export const api = {
  energyMix: () => request<EnergyMix>('/energy/mix'),
  bestWindow: (durationHours: number) =>
    request<BestWindow>(`/energy/best-window?duration=${durationHours}`),
  stations: () => request<ChargingStation[]>('/chargers'),
  reservations: () => request<Reservation[]>('/reservations'),
  occupancy: (from: string, to: string) =>
    request<OccupiedSlot[]>(`/reservations/occupancy?${new URLSearchParams({ from, to })}`),
  createReservation: (input: CreateReservation) =>
    request<Reservation>('/reservations', { method: 'POST', body: JSON.stringify(input) }),
  cancelReservation: (id: string) =>
    request<Reservation>(`/reservations/${id}`, { method: 'DELETE' }),
};
