import { api } from "@admin/services/api/client";
import type { CheckIn, CheckInRequest } from "@admin/types/api";

export const checkInService = {
  status: (ticketNumber: string) =>
    api.get<CheckIn>(`/checkins/${encodeURIComponent(ticketNumber)}`),
  checkIn: (body: CheckInRequest) => api.post<CheckIn>("/checkins", body),
};
