import { api } from "@admin/services/api/client";
import type { CurrentUser } from "@admin/types/auth";
import type {
  AdminUpdateUserRequest,
  ChangePasswordRequest,
  CreateUserRequest,
  Page,
  PageQuery,
  Role,
  UpdateProfileRequest,
  User,
} from "@admin/types/api";
import type { UserStatus } from "@admin/types/auth";

export interface UserListParams extends PageQuery {
  status?: UserStatus;
  role?: Role;
  q?: string;
}

export const userService = {
  me: () => api.get<CurrentUser>("/users/me"),
  updateMe: (body: UpdateProfileRequest) => api.put<CurrentUser>("/users/me", body),
  changePassword: (body: ChangePasswordRequest) => api.post<void>("/users/me/password", body),

  list: (params: UserListParams) => api.get<Page<User>>("/admin/users", { ...params }),
  get: (id: string) => api.get<User>(`/admin/users/${id}`),
  create: (body: CreateUserRequest) => api.post<User>("/admin/users", body),
  update: (id: string, body: AdminUpdateUserRequest) => api.put<User>(`/admin/users/${id}`, body),
  changeStatus: (id: string, status: UserStatus) =>
    api.patch<User>(`/admin/users/${id}/status`, { status }),
  changeRole: (id: string, role: Role, storeIds?: string[]) =>
    api.patch<User>(`/admin/users/${id}/role`, { role, storeIds }),
};
