import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { queryKeys } from "@admin/constants/queryKeys";
import { reportService } from "@admin/services/reports/reportService";
import type { PageQuery, ReportFilter } from "@admin/types/api";

export function useReservationReport(filter: ReportFilter, enabled = true) {
  return useQuery({
    queryKey: queryKeys.reports.of("reservations", filter),
    queryFn: () => reportService.reservations(filter),
    enabled,
  });
}

export function useJourneyReport(filter: ReportFilter & PageQuery, enabled = true) {
  return useQuery({
    queryKey: queryKeys.reports.of("journeys", filter),
    queryFn: () => reportService.journeys(filter),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useSeatUtilizationReport(filter: ReportFilter, enabled = true) {
  return useQuery({
    queryKey: queryKeys.reports.of("seat-utilization", filter),
    queryFn: () => reportService.seatUtilization(filter),
    enabled,
  });
}

export function useStoreReport(filter: ReportFilter, enabled = true) {
  return useQuery({
    queryKey: queryKeys.reports.of("store", filter),
    queryFn: () => reportService.store(filter),
    enabled,
  });
}
