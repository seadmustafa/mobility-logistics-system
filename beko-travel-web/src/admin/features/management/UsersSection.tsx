import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { StatusBadge } from "@admin/components/common/StatusBadge";
import { EmptyState } from "@admin/components/feedback/EmptyState";
import { QueryState } from "@admin/components/feedback/QueryState";
import { toast } from "@admin/components/feedback/toastStore";
import { CheckboxGroup } from "@admin/components/forms/CheckboxGroup";
import { FormModal } from "@admin/components/forms/FormModal";
import { Badge } from "@admin/components/ui/Badge";
import { Button } from "@admin/components/ui/Button";
import { Input } from "@admin/components/ui/Input";
import { Modal } from "@admin/components/ui/Modal";
import { Pagination } from "@admin/components/ui/Pagination";
import { Select } from "@admin/components/ui/Select";
import { Table, type Column } from "@admin/components/ui/Table";
import { queryKeys } from "@admin/constants/queryKeys";
import { useAuth } from "@admin/features/auth/useAuth";
import { useDebouncedValue } from "@admin/hooks/useDebouncedValue";
import { useLocale } from "@admin/hooks/useLocale";
import { userService } from "@admin/services/users/userService";
import {
  LANGUAGES,
  ROLES,
  THEMES,
  type Language,
  type Role,
  type Theme,
  type UserStatus,
} from "@admin/types/auth";
import type { User } from "@admin/types/api";
import { errorMessage } from "@admin/utils/errors";
import { fullName } from "@admin/utils/format";
import { useInvalidatingMutation, useStores, useUsers } from "./queries";
import { useStatusToggle } from "./useStatusToggle";

function useStoreOptions() {
  const stores = useStores({ status: "ACTIVE", size: 100 });
  return (stores.data?.items ?? []).map((s) => ({ value: s.id, label: `${s.code} · ${s.name}` }));
}

const createSchema = z
  .object({
    username: z
      .string()
      .trim()
      .regex(/^[A-Za-z0-9._-]{3,50}$/, "validation.username"),
    email: z.email("validation.email"),
    password: z.string().min(8, "validation.passwordMin").max(128, "validation.tooLong"),
    firstName: z.string().trim().min(1, "validation.required").max(100, "validation.tooLong"),
    lastName: z.string().trim().min(1, "validation.required").max(100, "validation.tooLong"),
    role: z.enum(ROLES),
    preferredLanguage: z.enum(LANGUAGES),
    storeIds: z.array(z.string()),
  })
  .refine((v) => v.role !== "STORE_MANAGER" || v.storeIds.length > 0, {
    path: ["storeIds"],
    message: "validation.storesRequired",
  });
type CreateValues = z.infer<typeof createSchema>;

function CreateUserForm({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation(["management", "common"]);
  const storeOptions = useStoreOptions();
  const [serverError, setServerError] = useState<string | null>(null);
  const save = useInvalidatingMutation(userService.create, [queryKeys.users.all]);
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateValues>({
    resolver: zodResolver(createSchema),
    defaultValues: {
      username: "",
      email: "",
      password: "",
      firstName: "",
      lastName: "",
      role: "USER",
      preferredLanguage: "en",
      storeIds: [],
    },
  });
  const role = useWatch({ control, name: "role" });
  const err = (m?: string) => (m ? t(m, { ns: "common" }) : undefined);
  const onSubmit = handleSubmit((v) =>
    save.mutate(
      { ...v, storeIds: v.role === "STORE_MANAGER" ? v.storeIds : undefined },
      {
        onSuccess: () => {
          toast.success(t("users.created"));
          onClose();
        },
        onError: (e) => setServerError(errorMessage(e, t)),
      },
    ),
  );
  return (
    <FormModal
      open
      title={t("users.create")}
      onClose={onClose}
      onSubmit={onSubmit}
      submitting={save.isPending}
      error={serverError}
      size="lg"
    >
      <div className="grid-2">
        <Input
          id="u-username"
          label={t("users.username")}
          required
          autoComplete="off"
          error={err(errors.username?.message)}
          {...register("username")}
        />
        <Input
          id="u-email"
          type="email"
          label={t("users.email")}
          required
          error={err(errors.email?.message)}
          {...register("email")}
        />
        <Input
          id="u-first"
          label={t("users.firstName")}
          required
          error={err(errors.firstName?.message)}
          {...register("firstName")}
        />
        <Input
          id="u-last"
          label={t("users.lastName")}
          required
          error={err(errors.lastName?.message)}
          {...register("lastName")}
        />
        <Input
          id="u-password"
          type="password"
          autoComplete="new-password"
          label={t("users.password")}
          required
          error={err(errors.password?.message)}
          {...register("password")}
        />
        <Select
          id="u-role"
          label={t("users.role")}
          options={ROLES.map((r) => ({ value: r, label: t(`common:roles.${r}`) }))}
          {...register("role")}
        />
        <Select
          id="u-lang"
          label={t("users.language")}
          options={LANGUAGES.map((l) => ({ value: l, label: t(`common:languages.${l}`) }))}
          {...register("preferredLanguage")}
        />
      </div>
      {role === "STORE_MANAGER" && (
        <Controller
          control={control}
          name="storeIds"
          render={({ field }) => (
            <CheckboxGroup
              legend={t("users.stores")}
              options={storeOptions}
              value={field.value}
              onChange={field.onChange}
              error={err(errors.storeIds?.message)}
            />
          )}
        />
      )}
    </FormModal>
  );
}

const editSchema = z.object({
  email: z.email("validation.email"),
  firstName: z.string().trim().min(1, "validation.required").max(100, "validation.tooLong"),
  lastName: z.string().trim().min(1, "validation.required").max(100, "validation.tooLong"),
  preferredLanguage: z.enum(LANGUAGES),
  preferredTheme: z.enum(THEMES),
  storeIds: z.array(z.string()),
});
type EditValues = z.infer<typeof editSchema>;

function EditUserForm({ user, onClose }: { user: User; onClose: () => void }) {
  const { t } = useTranslation(["management", "common"]);
  const storeOptions = useStoreOptions();
  const isManager = user.roles.includes("STORE_MANAGER");
  const [serverError, setServerError] = useState<string | null>(null);
  const save = useInvalidatingMutation(
    (v: EditValues) =>
      userService.update(user.id, { ...v, storeIds: isManager ? v.storeIds : null }),
    [queryKeys.users.all],
  );
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<EditValues>({
    resolver: zodResolver(editSchema),
    defaultValues: {
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      preferredLanguage: user.preferredLanguage as Language,
      preferredTheme: user.preferredTheme as Theme,
      storeIds: user.storeIds,
    },
  });
  const err = (m?: string) => (m ? t(m, { ns: "common" }) : undefined);
  const onSubmit = handleSubmit((v) =>
    save.mutate(v, {
      onSuccess: () => {
        toast.success(t("users.updated"));
        onClose();
      },
      onError: (e) => setServerError(errorMessage(e, t)),
    }),
  );
  return (
    <FormModal
      open
      title={t("users.editTitle", { username: user.username })}
      onClose={onClose}
      onSubmit={onSubmit}
      submitting={save.isPending}
      error={serverError}
      size="lg"
    >
      <div className="grid-2">
        <Input
          id="e-email"
          type="email"
          label={t("users.email")}
          required
          error={err(errors.email?.message)}
          {...register("email")}
        />
        <Input
          id="e-first"
          label={t("users.firstName")}
          required
          error={err(errors.firstName?.message)}
          {...register("firstName")}
        />
        <Input
          id="e-last"
          label={t("users.lastName")}
          required
          error={err(errors.lastName?.message)}
          {...register("lastName")}
        />
        <Select
          id="e-lang"
          label={t("users.language")}
          options={LANGUAGES.map((l) => ({ value: l, label: t(`common:languages.${l}`) }))}
          {...register("preferredLanguage")}
        />
        <Select
          id="e-theme"
          label={t("users.theme")}
          options={THEMES.map((l) => ({ value: l, label: t(`common:themes.${l}`) }))}
          {...register("preferredTheme")}
        />
      </div>
      {isManager && (
        <Controller
          control={control}
          name="storeIds"
          render={({ field }) => (
            <CheckboxGroup
              legend={t("users.stores")}
              options={storeOptions}
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />
      )}
    </FormModal>
  );
}

function RoleDialog({ user, onClose }: { user: User; onClose: () => void }) {
  const { t } = useTranslation(["management", "common"]);
  const storeOptions = useStoreOptions();
  const [role, setRole] = useState<Role>(user.roles[0] ?? "USER");
  const [storeIds, setStoreIds] = useState<string[]>(user.storeIds);
  const [error, setError] = useState<string | null>(null);
  const save = useInvalidatingMutation(
    () => userService.changeRole(user.id, role, role === "STORE_MANAGER" ? storeIds : undefined),
    [queryKeys.users.all],
  );
  return (
    <FormModal
      open
      title={t("users.changeRoleTitle", { username: user.username })}
      onClose={onClose}
      submitting={save.isPending}
      submitLabel={t("users.changeRole")}
      error={error}
      onSubmit={(e) => {
        e.preventDefault();
        if (role === "STORE_MANAGER" && storeIds.length === 0) {
          setError(t("validation.storesRequired", { ns: "common" }));
          return;
        }
        save.mutate(undefined, {
          onSuccess: () => {
            toast.success(t("users.roleChanged"));
            onClose();
          },
          onError: (err) => setError(errorMessage(err, t)),
        });
      }}
    >
      <p className="muted">{t("users.roleChangeHint")}</p>
      <Select
        id="role-select"
        label={t("users.role")}
        value={role}
        onChange={(e) => setRole(e.target.value as Role)}
        options={ROLES.map((r) => ({ value: r, label: t(`common:roles.${r}`) }))}
      />
      {role === "STORE_MANAGER" && (
        <CheckboxGroup
          legend={t("users.stores")}
          options={storeOptions}
          value={storeIds}
          onChange={setStoreIds}
        />
      )}
    </FormModal>
  );
}

function UserView({ user, onClose }: { user: User; onClose: () => void }) {
  const { t } = useTranslation(["management", "common"]);
  const fmt = useLocale();
  return (
    <Modal open title={user.username} onClose={onClose}>
      <dl className="detail-grid">
        <div>
          <dt>{t("users.name")}</dt>
          <dd>{fullName(user)}</dd>
        </div>
        <div>
          <dt>{t("users.email")}</dt>
          <dd>{user.email}</dd>
        </div>
        <div>
          <dt>{t("users.role")}</dt>
          <dd>{user.roles.map((r) => t(`common:roles.${r}`)).join(", ")}</dd>
        </div>
        <div>
          <dt>{t("common:labels.status")}</dt>
          <dd>
            <StatusBadge status={user.status} />
          </dd>
        </div>
        <div>
          <dt>{t("users.language")}</dt>
          <dd>{t(`common:languages.${user.preferredLanguage}`)}</dd>
        </div>
        <div>
          <dt>{t("users.lastLogin")}</dt>
          <dd>{fmt.dateTime(user.lastLoginAt)}</dd>
        </div>
        <div>
          <dt>{t("users.createdAt")}</dt>
          <dd>{fmt.dateTime(user.createdAt)}</dd>
        </div>
      </dl>
    </Modal>
  );
}

type Dialog = { kind: "create" } | { kind: "edit" | "role" | "view"; user: User } | null;

export function UsersSection() {
  const { t } = useTranslation(["management", "common"]);
  const fmt = useLocale();
  const { user: me } = useAuth();
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState<Role | "">("");
  const [dialog, setDialog] = useState<Dialog>(null);
  const q = useDebouncedValue(search.trim());
  const query = useUsers({ q: q || undefined, role: role || undefined, page, size: 20 });
  const toggle = useStatusToggle<UserStatus>(userService.changeStatus, [queryKeys.users.all]);

  const columns: Column<User>[] = [
    { key: "username", header: t("users.username"), render: (u) => <strong>{u.username}</strong> },
    { key: "name", header: t("users.name"), render: (u) => fullName(u) },
    { key: "email", header: t("users.email"), render: (u) => u.email, hideOnMobile: true },
    {
      key: "role",
      header: t("users.role"),
      render: (u) => (
        <div className="row">
          {u.roles.map((r) => (
            <Badge key={r} tone="primary">
              {t(`common:roles.${r}`)}
            </Badge>
          ))}
        </div>
      ),
    },
    {
      key: "status",
      header: t("common:labels.status"),
      render: (u) => <StatusBadge status={u.status} />,
    },
    {
      key: "created",
      header: t("users.createdAt"),
      render: (u) => fmt.date(u.createdAt),
      hideOnMobile: true,
    },
    {
      key: "actions",
      header: t("common:labels.actions"),
      render: (u) => {
        const self = u.id === me?.id;
        return (
          <div className="row">
            <Button variant="ghost" size="sm" onClick={() => setDialog({ kind: "view", user: u })}>
              {t("common:actions.view")}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setDialog({ kind: "edit", user: u })}>
              {t("common:actions.edit")}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={self}
              onClick={() => setDialog({ kind: "role", user: u })}
            >
              {t("users.changeRole")}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={self}
              onClick={() =>
                toggle.request({
                  id: u.id,
                  name: u.username,
                  status: u.status === "ACTIVE" ? "INACTIVE" : "ACTIVE",
                })
              }
            >
              {u.status === "ACTIVE" ? t("deactivate") : t("activate")}
            </Button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="stack">
      <div className="row-between">
        <h2>{t("tabs.users")}</h2>
        <Button icon={<Plus size={16} />} onClick={() => setDialog({ kind: "create" })}>
          {t("users.create")}
        </Button>
      </div>
      <div className="filters">
        <Input
          id="user-search"
          type="search"
          label={t("common:actions.search")}
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(0);
          }}
        />
        <Select
          id="user-role"
          label={t("users.role")}
          value={role}
          placeholder={t("common:labels.all")}
          options={ROLES.map((r) => ({ value: r, label: t(`common:roles.${r}`) }))}
          onChange={(e) => {
            setRole(e.target.value as Role | "");
            setPage(0);
          }}
        />
      </div>
      <QueryState
        query={query}
        isEmpty={(d) => d.items.length === 0}
        empty={<EmptyState title={t("users.empty")} />}
      >
        {(data) => (
          <>
            <Table
              columns={columns}
              rows={data.items}
              rowKey={(u) => u.id}
              caption={t("tabs.users")}
            />
            <Pagination
              page={data.page}
              totalPages={data.totalPages}
              totalElements={data.totalElements}
              onChange={setPage}
            />
          </>
        )}
      </QueryState>
      {dialog?.kind === "create" && <CreateUserForm onClose={() => setDialog(null)} />}
      {dialog?.kind === "edit" && (
        <EditUserForm user={dialog.user} onClose={() => setDialog(null)} />
      )}
      {dialog?.kind === "role" && <RoleDialog user={dialog.user} onClose={() => setDialog(null)} />}
      {dialog?.kind === "view" && <UserView user={dialog.user} onClose={() => setDialog(null)} />}
      {toggle.dialog}
    </div>
  );
}
