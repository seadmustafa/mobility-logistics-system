import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@admin/constants/queryKeys";
import { reservationService } from "@admin/services/reservations/reservationService";
import type {
  CreateReservationRequest,
  Reservation,
  ReservationListParams,
} from "@admin/types/api";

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
    queryKey: queryKeys.reservations.detail(id ?? ""),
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

function useReservationUpdate(mutationFn: (id: string) => Promise<Reservation>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (reservation) => {
      queryClient.setQueryData(queryKeys.reservations.detail(reservation.id), reservation);
      void queryClient.invalidateQueries({ queryKey: queryKeys.reservations.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.journeys.all });
    },
  });
}

/** Confirms a website hold (after the customer confirmed on WhatsApp). */
export function useConfirmReservation() {
  return useReservationUpdate((id) => reservationService.confirm(id));
}

/** Gives the customer more time to confirm. */
export function useExtendHold() {
  return useReservationUpdate((id) => reservationService.extendHold(id));
}
