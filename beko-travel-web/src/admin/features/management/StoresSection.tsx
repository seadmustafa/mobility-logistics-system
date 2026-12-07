import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { StatusBadge } from "@admin/components/common/StatusBadge";
import { EmptyState } from "@admin/components/feedback/EmptyState";
import { QueryState } from "@admin/components/feedback/QueryState";
import { toast } from "@admin/components/feedback/toastStore";
import { FormModal } from "@admin/components/forms/FormModal";
import { Button } from "@admin/components/ui/Button";
import { Input } from "@admin/components/ui/Input";
import { Pagination } from "@admin/components/ui/Pagination";
import { Table, type Column } from "@admin/components/ui/Table";
import { queryKeys } from "@admin/constants/queryKeys";
import { storeService } from "@admin/services/management/managementService";
import type { Store, StoreRequest } from "@admin/types/api";
import { errorMessage } from "@admin/utils/errors";
import { useInvalidatingMutation, useStores } from "./queries";
import { useStatusToggle } from "./useStatusToggle";

const schema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9-]{2,20}$/, "validation.code"),
  name: z.string().trim().min(1, "validation.required").max(150, "validation.tooLong"),
  address: z.string().trim().max(255, "validation.tooLong"),
  city: z.string().trim().min(1, "validation.required").max(100, "validation.tooLong"),
  country: z
    .string()
    .trim()
    .regex(/^[A-Z]{2}$/, "validation.country"),
  timezone: z.string().trim().min(1, "validation.required"),
});
type StoreValues = z.infer<typeof schema>;

const TIMEZONES = [
  "Europe/Tirane",
  "Europe/Rome",
  "Europe/Paris",
  "Europe/Podgorica",
  "Europe/Belgrade",
  "Europe/Athens",
  "Europe/Istanbul",
  "UTC",
];

function StoreForm({ store, onClose }: { store: Store | null; onClose: () => void }) {
  const { t } = useTranslation(["management", "common"]);
  const [serverError, setServerError] = useState<string | null>(null);
  const save = useInvalidatingMutation(
    (body: StoreRequest) =>
      store ? storeService.update(store.id, body) : storeService.create(body),
    [queryKeys.stores.all],
  );
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<StoreValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      code: store?.code ?? "",
      name: store?.name ?? "",
      address: store?.address ?? "",
      city: store?.city ?? "",
      country: store?.country ?? "AL",
      timezone: store?.timezone ?? "Europe/Tirane",
    },
  });
  const err = (m?: string) => (m ? t(m, { ns: "common" }) : undefined);

  const onSubmit = handleSubmit((v) =>
    save.mutate(
      { ...v, code: store ? undefined : v.code, address: v.address || undefined },
      {
        onSuccess: () => {
          toast.success(t(store ? "stores.updated" : "stores.created"));
          onClose();
        },
        onError: (e) => setServerError(errorMessage(e, t)),
      },
    ),
  );

  return (
    <FormModal
      open
      title={t(store ? "stores.edit" : "stores.create")}
      onClose={onClose}
      onSubmit={onSubmit}
      submitting={save.isPending}
      error={serverError}
    >
      <div className="grid-2">
        <Input
          id="store-code"
          label={t("stores.code")}
          required
          disabled={!!store}
          hint={store ? t("immutable") : undefined}
          error={err(errors.code?.message)}
          {...register("code")}
        />
        <Input
          id="store-name"
          label={t("stores.name")}
          required
          error={err(errors.name?.message)}
          {...register("name")}
        />
        <Input
          id="store-city"
          label={t("stores.city")}
          required
          error={err(errors.city?.message)}
          {...register("city")}
        />
        <Input
          id="store-country"
          label={t("stores.country")}
          required
          maxLength={2}
          hint={t("countryHint")}
          error={err(errors.country?.message)}
          {...register("country")}
        />
        <Input
          id="store-address"
          label={t("stores.address")}
          error={err(errors.address?.message)}
          {...register("address")}
        />
        <Controller
          control={control}
          name="timezone"
          render={({ field }) => (
            <Input
              id="store-tz"
              label={t("stores.timezone")}
              required
              list="tz-list"
              error={err(errors.timezone?.message)}
              {...field}
            />
          )}
        />
        <datalist id="tz-list">
          {TIMEZONES.map((tz) => (
            <option key={tz} value={tz} />
          ))}
        </datalist>
      </div>
    </FormModal>
  );
}

export function StoresSection() {
  const { t } = useTranslation(["management", "common"]);
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<Store | null | "new">(null);
  const query = useStores({ page, size: 20, sort: "code,asc" });
  const toggle = useStatusToggle(storeService.changeStatus, [queryKeys.stores.all]);

  const columns: Column<Store>[] = [
    {
      key: "code",
      header: t("stores.code"),
      render: (s) => <strong className="mono">{s.code}</strong>,
    },
    { key: "name", header: t("stores.name"), render: (s) => s.name },
    { key: "city", header: t("stores.city"), render: (s) => s.city },
    { key: "country", header: t("stores.country"), render: (s) => s.country },
    {
      key: "status",
      header: t("common:labels.status"),
      render: (s) => <StatusBadge status={s.status} />,
    },
    {
      key: "actions",
      header: t("common:labels.actions"),
      render: (s) => (
        <div className="row">
          <Button variant="ghost" size="sm" onClick={() => setEditing(s)}>
            {t("common:actions.edit")}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              toggle.request({
                id: s.id,
                name: s.code,
                status: s.status === "ACTIVE" ? "INACTIVE" : "ACTIVE",
              })
            }
          >
            {s.status === "ACTIVE" ? t("deactivate") : t("activate")}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="stack">
      <div className="row-between">
        <h2>{t("tabs.stores")}</h2>
        <Button icon={<Plus size={16} />} onClick={() => setEditing("new")}>
          {t("stores.create")}
        </Button>
      </div>
      <QueryState
        query={query}
        isEmpty={(d) => d.items.length === 0}
        empty={
          <EmptyState
            title={t("stores.empty")}
            action={<Button onClick={() => setEditing("new")}>{t("stores.create")}</Button>}
          />
        }
      >
        {(data) => (
          <>
            <Table
              columns={columns}
              rows={data.items}
              rowKey={(s) => s.id}
              caption={t("tabs.stores")}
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
      {editing && (
        <StoreForm store={editing === "new" ? null : editing} onClose={() => setEditing(null)} />
      )}
      {toggle.dialog}
    </div>
  );
}
