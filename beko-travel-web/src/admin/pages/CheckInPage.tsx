import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { PageHeader } from "@admin/components/common/PageHeader";
import { ErrorState } from "@admin/components/feedback/ErrorState";
import { EmptyState } from "@admin/components/feedback/EmptyState";
import { toast } from "@admin/components/feedback/toastStore";
import { Card } from "@admin/components/ui/Card";
import { CheckInForm } from "@admin/features/checkin/CheckInForm";
import { CheckInResult } from "@admin/features/checkin/CheckInResult";
import { useCheckIn, useLookupCheckIn } from "@admin/features/checkin/useCheckIn";
import type { CheckIn, CheckInRequest } from "@admin/types/api";
import { errorMessage } from "@admin/utils/errors";

export default function CheckInPage() {
  const { t } = useTranslation("checkin");
  const lookup = useLookupCheckIn();
  const checkIn = useCheckIn();
  const [result, setResult] = useState<{ status: CheckIn; request: CheckInRequest } | null>(null);

  const onLookup = (value: string) => {
    setResult(null);
    lookup.mutate(value, { onSuccess: setResult });
  };
  // Opened from the ticket's QR code (phone camera): look the ticket up straight away.
  const [params, setParams] = useSearchParams();
  const handledQr = useRef(false);
  useEffect(() => {
    const qr = params.get("qr");
    if (!qr || handledQr.current) return;
    handledQr.current = true;
    onLookup(qr);
    const next = new URLSearchParams(params);
    next.delete("qr");
    setParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onCheckIn = () => {
    if (!result) return;
    checkIn.mutate(result.request, {
      onSuccess: (status) => {
        setResult({ ...result, status });
        toast.success(t("success"));
      },
      onError: (error) => toast.error(errorMessage(error, t)),
    });
  };

  const notFound = lookup.error && "notFound" in (lookup.error as object);

  return (
    <div className="stack">
      <PageHeader title={t("title")} description={t("subtitle")} />
      <Card>
        <CheckInForm onLookup={onLookup} loading={lookup.isPending} />
      </Card>
      {lookup.isError &&
        (notFound ? <EmptyState title={t("notFound")} /> : <ErrorState error={lookup.error} />)}
      {result && (
        <CheckInResult
          result={result.status}
          onCheckIn={onCheckIn}
          checkingIn={checkIn.isPending}
        />
      )}
    </div>
  );
}
