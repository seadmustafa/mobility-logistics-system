import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { queryKeys } from "@admin/constants/queryKeys";
import { journeyService } from "@admin/services/journeys/journeyService";
import type { JourneySearchParams, ManagedJourneyParams } from "@admin/types/api";

export function useJourneys(params: JourneySearchParams, enabled = true) {
  return useQuery({
    queryKey: queryKeys.journeys.search(params),
    queryFn: ({ signal }) => journeyService.search(params, signal),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useManagedJourneys(params: ManagedJourneyParams, enabled = true) {
  return useQuery({
    queryKey: queryKeys.journeys.managed(params),
    queryFn: () => journeyService.managed(params),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useJourney(id: string) {
  return useQuery({
    queryKey: queryKeys.journeys.detail(id),
    queryFn: () => journeyService.get(id),
  });
}

/** Seat availability is volatile: always refetched when the screen is (re)opened. */
export function useJourneySeats(id: string) {
  return useQuery({
    queryKey: queryKeys.journeys.seats(id),
    queryFn: () => journeyService.seats(id),
    staleTime: 0,
    refetchOnWindowFocus: true,
  });
}
