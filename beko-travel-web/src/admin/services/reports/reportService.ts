import { api } from "@admin/services/api/client";
import type {
  JourneyReportRow,
  Page,
  PageQuery,
  ReportFilter,
  ReservationReport,
  SeatUtilizationRow,
  StoreReportRow,
  VisitorReport,
} from "@admin/types/api";

export const reportService = {
  reservations: (f: ReportFilter) => api.get<ReservationReport>("/reports/reservations", { ...f }),
  journeys: (f: ReportFilter & PageQuery) =>
    api.get<Page<JourneyReportRow>>("/reports/journeys", { ...f }),
  seatUtilization: (f: ReportFilter) =>
    api.get<SeatUtilizationRow[]>("/reports/seat-utilization", { ...f }),
  store: (f: ReportFilter) => api.get<StoreReportRow[]>("/reports/store", { ...f }),
  visitors: () => api.get<VisitorReport>("/reports/visitors"),
};
