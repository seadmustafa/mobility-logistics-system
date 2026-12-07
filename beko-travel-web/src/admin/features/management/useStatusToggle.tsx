import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { QueryKey } from "@tanstack/react-query";
import { ConfirmDialog } from "@admin/components/ui/ConfirmDialog";
import { toast } from "@admin/components/feedback/toastStore";
import { errorMessage } from "@admin/utils/errors";
import { useInvalidatingMutation } from "./queries";

interface Pending<S extends string> {
  id: string;
  name: string;
  status: S;
}

/**
 * Activate/deactivate with a confirmation dialog for every status change.
 * Returns a `request` function and the dialog element to render.
 */
export function useStatusToggle<S extends string>(
  change: (id: string, status: S) => Promise<unknown>,
  invalidate: QueryKey[],
) {
  const { t } = useTranslation(["management", "common"]);
  const [pending, setPending] = useState<Pending<S> | null>(null);
  const mutation = useInvalidatingMutation(
    ({ id, status }: Pending<S>) => change(id, status),
    invalidate,
  );

  const dialog = (
    <ConfirmDialog
      open={!!pending}
      title={t("statusConfirmTitle", { name: pending?.name ?? "" })}
      message={
        pending ? t("statusConfirmMessage", { status: t(`common:status.${pending.status}`) }) : ""
      }
      confirmLabel={t("common:actions.confirm")}
      cancelLabel={t("common:actions.cancel")}
      destructive={pending?.status !== "ACTIVE"}
      loading={mutation.isPending}
      onCancel={() => setPending(null)}
      onConfirm={() =>
        pending &&
        mutation.mutate(pending, {
          onSuccess: () => {
            toast.success(t("statusChanged"));
            setPending(null);
          },
          onError: (error) => {
            toast.error(errorMessage(error, t));
            setPending(null);
          },
        })
      }
    />
  );

  return { request: (p: Pending<S>) => setPending(p), dialog };
}
