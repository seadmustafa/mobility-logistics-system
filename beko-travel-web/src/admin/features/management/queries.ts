import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryKey,
} from "@tanstack/react-query";
import { queryKeys } from "@admin/constants/queryKeys";
import {
  busService,
  routeService,
  storeService,
  type ListParams,
} from "@admin/services/management/managementService";
import { userService, type UserListParams } from "@admin/services/users/userService";
import type { BusStatus, RouteStatus, StoreStatus } from "@admin/types/api";

export function useUsers(params: UserListParams, enabled = true) {
  return useQuery({
    queryKey: queryKeys.users.list(params),
    queryFn: () => userService.list(params),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useStores(params: ListParams<StoreStatus> = {}, enabled = true) {
  return useQuery({
    queryKey: queryKeys.stores.list(params),
    queryFn: () => storeService.list(params),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useBuses(
  params: ListParams<BusStatus> & { storeId?: string } = {},
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.buses.list(params),
    queryFn: () => busService.list(params),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useBusSeats(busId: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.buses.seats(busId),
    queryFn: () => busService.seats(busId),
    enabled,
  });
}

export function useRoutes(params: ListParams<RouteStatus> = {}, enabled = true) {
  return useQuery({
    queryKey: queryKeys.routes.list(params),
    queryFn: () => routeService.list(params),
    placeholderData: keepPreviousData,
    enabled,
  });
}

/** Generic mutation that invalidates the given query groups on success. */
export function useInvalidatingMutation<TVars, TResult>(
  fn: (vars: TVars) => Promise<TResult>,
  invalidate: QueryKey[],
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      invalidate.forEach((queryKey) => void queryClient.invalidateQueries({ queryKey }));
    },
  });
}
