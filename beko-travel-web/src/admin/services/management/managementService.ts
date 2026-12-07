import { api } from "@admin/services/api/client";
import type {
  Bus,
  BusRequest,
  BusStatus,
  Page,
  PageQuery,
  Route,
  RouteRequest,
  RouteStatus,
  RouteStop,
  RouteStopRequest,
  Seat,
  SeatRequest,
  Store,
  StoreRequest,
  StoreStatus,
} from "@admin/types/api";

export interface ListParams<S> extends PageQuery {
  status?: S;
  q?: string;
}

export const storeService = {
  list: (params: ListParams<StoreStatus> = {}) => api.get<Page<Store>>("/stores", { ...params }),
  create: (body: StoreRequest) => api.post<Store>("/stores", body),
  update: (id: string, body: StoreRequest) => api.put<Store>(`/stores/${id}`, body),
  changeStatus: (id: string, status: StoreStatus) =>
    api.patch<Store>(`/stores/${id}/status`, { status }),
};

export const busService = {
  list: (params: ListParams<BusStatus> & { storeId?: string } = {}) =>
    api.get<Page<Bus>>("/buses", { ...params }),
  create: (body: BusRequest) => api.post<Bus>("/buses", body),
  update: (id: string, body: BusRequest) => api.put<Bus>(`/buses/${id}`, body),
  changeStatus: (id: string, status: BusStatus) =>
    api.patch<Bus>(`/buses/${id}/status`, { status }),
  seats: (id: string) => api.get<Seat[]>(`/buses/${id}/seats`),
  addSeats: (id: string, seats: SeatRequest[]) => api.post<Seat[]>(`/buses/${id}/seats`, { seats }),
  updateSeat: (id: string, seatId: string, body: SeatRequest) =>
    api.put<Seat>(`/buses/${id}/seats/${seatId}`, body),
};

export const routeService = {
  list: (params: ListParams<RouteStatus> = {}) => api.get<Page<Route>>("/routes", { ...params }),
  get: (id: string) => api.get<Route>(`/routes/${id}`),
  create: (body: RouteRequest) => api.post<Route>("/routes", body),
  update: (id: string, body: RouteRequest) => api.put<Route>(`/routes/${id}`, body),
  changeStatus: (id: string, status: RouteStatus) =>
    api.patch<Route>(`/routes/${id}/status`, { status }),
  addStop: (id: string, body: RouteStopRequest) => api.post<RouteStop>(`/routes/${id}/stops`, body),
  updateStop: (id: string, stopId: string, body: RouteStopRequest) =>
    api.put<RouteStop>(`/routes/${id}/stops/${stopId}`, body),
};
