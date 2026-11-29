import { QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from './api';

const MINUTE = 60_000;

/** A 4xx answer will not change by asking again. */
const isClientError = (error: Error) =>
  error instanceof ApiError && error.status >= 400 && error.status < 500;

export const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: MINUTE,
        retry: (failures, error) => failures < 1 && !isClientError(error),
      },
    },
  });

export const useEnergyMix = () =>
  useQuery({
    queryKey: ['energy', 'mix'],
    queryFn: api.energyMix,
    refetchInterval: 5 * MINUTE,
  });

export const useBestWindow = (durationHours: number) =>
  useQuery({
    queryKey: ['energy', 'best-window', durationHours],
    queryFn: () => api.bestWindow(durationHours),
  });

export const useStations = () =>
  useQuery({ queryKey: ['stations'], queryFn: api.stations, staleTime: Infinity });

export const useReservations = () =>
  useQuery({ queryKey: ['reservations', 'mine'], queryFn: api.reservations });

export interface TimeRange {
  from: string;
  to: string;
}

export const useOccupancy = (range: TimeRange | null) =>
  useQuery({
    queryKey: ['reservations', 'occupancy', range],
    queryFn: () => (range ? api.occupancy(range.from, range.to) : []),
    enabled: range !== null,
    refetchInterval: MINUTE,
    placeholderData: (previous) => previous,
  });

/** On failure the data may be outdated too (the slot was taken), so it always refreshes. */
function useReservationMutation<TInput, TResult>(mutationFn: (input: TInput) => Promise<TResult>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    // Not awaited: a refreshed list can remove the button that still has to show its message.
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['reservations'] });
    },
  });
}

export const useCreateReservation = () => useReservationMutation(api.createReservation);
export const useCancelReservation = () => useReservationMutation(api.cancelReservation);
