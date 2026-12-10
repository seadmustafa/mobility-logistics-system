import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@admin/constants/queryKeys";
import { shipmentService } from "@admin/services/shipments/shipmentService";
import type {
  PaymentMethod,
  Shipment,
  ShipmentListParams,
  ShipmentRequest,
  ShipmentStatus,
} from "@admin/types/api";

export function useShipments(params: ShipmentListParams) {
  return useQuery({
    queryKey: queryKeys.shipments.list(params),
    queryFn: () => shipmentService.list(params),
    placeholderData: keepPreviousData,
  });
}

function useShipmentMutation<V>(mutationFn: (variables: V) => Promise<Shipment>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.shipments.all });
    },
  });
}

export function useSaveShipment() {
  return useShipmentMutation(({ id, body }: { id?: string; body: ShipmentRequest }) =>
    id ? shipmentService.update(id, body) : shipmentService.create(body),
  );
}

export function useShipmentStatus() {
  return useShipmentMutation(({ id, status }: { id: string; status: ShipmentStatus }) =>
    shipmentService.setStatus(id, status),
  );
}

export function usePayShipment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, method }: { id: string; method: PaymentMethod }) =>
      shipmentService.pay(id, method),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.shipments.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.reports.all });
    },
  });
}
