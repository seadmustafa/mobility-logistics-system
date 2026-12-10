import { api } from "@admin/services/api/client";
import type {
  Page,
  PaymentMethod,
  Shipment,
  ShipmentListParams,
  ShipmentRequest,
  ShipmentStatus,
} from "@admin/types/api";

/** Suitcases, parcels and cargo (ADMIN and STORE_MANAGER). */
export const shipmentService = {
  list: (params: ShipmentListParams) => api.get<Page<Shipment>>("/shipments", { ...params }),
  get: (id: string) => api.get<Shipment>(`/shipments/${id}`),
  create: (body: ShipmentRequest) => api.post<Shipment>("/shipments", body),
  update: (id: string, body: ShipmentRequest) => api.put<Shipment>(`/shipments/${id}`, body),
  setStatus: (id: string, status: ShipmentStatus) =>
    api.post<Shipment>(`/shipments/${id}/status`, { status }),
  /** Payment → fiscal receipt (same numbering as tickets). */
  pay: (id: string, method: PaymentMethod) =>
    api.post<Shipment>(`/shipments/${id}/payment`, { method }),
  /** Printable shipment note, with the fiscal invoice once paid. */
  notePdf: (id: string) => api.blob(`/shipments/${id}/note.pdf`),
};
