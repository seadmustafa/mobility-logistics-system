import { api } from "@admin/services/api/client";
import type {
  Journey,
  JourneyDetails,
  JourneyRequest,
  JourneySearchParams,
  JourneySeatMap,
  JourneyStatus,
  JourneySummary,
  ManagedJourneyParams,
  Page,
} from "@admin/types/api";

export const journeyService = {
  search: (params: JourneySearchParams, signal?: AbortSignal) =>
    api.get<Page<JourneySummary>>("/journeys", { ...params }, signal),
  get: (id: string) => api.get<JourneyDetails>(`/journeys/${id}`),
  seats: (id: string) => api.get<JourneySeatMap>(`/journeys/${id}/seats`),
  managed: (params: ManagedJourneyParams) =>
    api.get<Page<Journey>>("/journeys/managed", { ...params }),
  create: (body: JourneyRequest) => api.post<Journey>("/journeys", body),
  update: (id: string, body: JourneyRequest) => api.put<Journey>(`/journeys/${id}`, body),
  changeStatus: (id: string, status: JourneyStatus) =>
    api.patch<Journey>(`/journeys/${id}/status`, { status }),
  cancel: (id: string) => api.post<Journey>(`/journeys/${id}/cancel`),
};
