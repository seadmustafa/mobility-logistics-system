import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/constants/queryKeys';
import { reservationService } from '@/services/reservations/reservationService';
import type { CreateReservationRequest, ReservationListParams } from '@/types/api';

export function useReservations(params: ReservationListParams, enabled = true) {
  return useQuery({
    queryKey: queryKeys.reservations.list(params),
    queryFn: () => reservationService.list(params),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useReservation(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.reservations.detail(id ?? ''),
    queryFn: () => reservationService.get(id as string),
    enabled: !!id,
  });
}

export function useTicket(id: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.reservations.ticket(id),
    queryFn: () => reservationService.ticket(id),
    enabled,
  });
}

export function useCreateReservation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateReservationRequest) => reservationService.create(body),
    onSettled: (_data, _error, body) => {
      // Success or conflict: availability changed either way.
      void queryClient.invalidateQueries({ queryKey: queryKeys.journeys.seats(body.journeyId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.journeys.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.reservations.all });
    },
  });
}

export function useCancelReservation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => reservationService.cancel(id),
    onSuccess: (reservation) => {
      queryClient.setQueryData(queryKeys.reservations.detail(reservation.id), reservation);
      void queryClient.invalidateQueries({ queryKey: queryKeys.reservations.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.journeys.all });
    },
  });
}
