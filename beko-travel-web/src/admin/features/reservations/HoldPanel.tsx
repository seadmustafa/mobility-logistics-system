import { CheckCircle2, Clock, MessageCircle, TimerReset, XCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "@admin/components/feedback/toastStore";
import { Badge } from "@admin/components/ui/Badge";
import { Button } from "@admin/components/ui/Button";
import { Card } from "@admin/components/ui/Card";
import { useAuth } from "@admin/features/auth/useAuth";
import { useLocale } from "@admin/hooks/useLocale";
import type { Reservation } from "@admin/types/api";
import { errorMessage } from "@admin/utils/errors";
import { canManageHold, canOfferCancellation, holdTimeLeft, whatsappChatUrl } from "./mappers";
import { useConfirmReservation, useExtendHold } from "./queries";

/**
 * Website booking panel: who booked (with a WhatsApp link to reply), and, while the seats are held, the
 * staff actions. Staff confirm once the customer has confirmed on WhatsApp; unconfirmed holds expire on
 * their own and release the seats.
 */
export function HoldPanel({
  reservation,
  onRelease,
}: {
  reservation: Reservation;
  /** Opens the (shared) cancel dialog, worded as "release seats" for a hold. */
  onRelease: () => void;
}) {
  const { t } = useTranslation(["reservations", "common"]);
  const fmt = useLocale();
  const { user } = useAuth();
  const confirm = useConfirmReservation();
  const extend = useExtendHold();
  const contact = reservation.contact;
  const pending = reservation.status === "PENDING";
  const manage = canManageHold(reservation, user);
  const chat = whatsappChatUrl(contact?.phone);
  const busy = confirm.isPending || extend.isPending;

  const onConfirm = () =>
    confirm.mutate(reservation.id, {
      onSuccess: () => toast.success(t("hold.confirmedToast")),
      onError: (error) => toast.error(errorMessage(error, t)),
    });
  const onExtend = () =>
    extend.mutate(reservation.id, {
      onSuccess: (r) => toast.success(t("hold.extendedToast", { time: fmt.dateTime(r.expiresAt) })),
      onError: (error) => toast.error(errorMessage(error, t)),
    });

  return (
    <Card
      title={t("hold.title")}
      actions={
        pending ? (
          <Badge tone="warning">{t("hold.waiting")}</Badge>
        ) : (
          <Badge tone="neutral">{t("source.WEB")}</Badge>
        )
      }
    >
      {pending && reservation.expiresAt && (
        <div className="alert alert-warning" role="status">
          <Clock size={16} aria-hidden="true" />{" "}
          {t("hold.heldUntil", {
            time: fmt.dateTime(reservation.expiresAt),
            left: holdTimeLeft(reservation.expiresAt),
          })}
        </div>
      )}
      {reservation.status === "EXPIRED" && (
        <div className="alert alert-info" role="status">
          {t("hold.expiredInfo")}
        </div>
      )}

      <dl className="detail-grid">
        <div>
          <dt>{t("hold.contactName")}</dt>
          <dd>{contact?.name ?? "—"}</dd>
        </div>
        <div>
          <dt>{t("phone")}</dt>
          <dd>
            {contact?.phone ? (
              <span className="row">
                <span className="mono">{contact.phone}</span>
                {chat && (
                  <a
                    className="btn btn-secondary btn-sm"
                    href={chat}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <MessageCircle size={14} aria-hidden="true" /> {t("hold.openWhatsapp")}
                  </a>
                )}
              </span>
            ) : (
              "—"
            )}
          </dd>
        </div>
        <div>
          <dt>{t("email")}</dt>
          <dd>{contact?.email ?? "—"}</dd>
        </div>
        {contact?.notes && (
          <div>
            <dt>{t("hold.notes")}</dt>
            <dd className="pre-line">{contact.notes}</dd>
          </div>
        )}
      </dl>

      {pending && (manage || canOfferCancellation(reservation, user)) && (
        <div className="row no-print">
          {manage && (
            <>
              <Button
                variant="primary"
                icon={<CheckCircle2 size={16} />}
                onClick={onConfirm}
                loading={confirm.isPending}
                disabled={busy}
              >
                {t("hold.confirm")}
              </Button>
              <Button
                variant="secondary"
                icon={<TimerReset size={16} />}
                onClick={onExtend}
                loading={extend.isPending}
                disabled={busy}
              >
                {t("hold.extend")}
              </Button>
            </>
          )}
          {canOfferCancellation(reservation, user) && (
            <Button
              variant="danger"
              icon={<XCircle size={16} />}
              onClick={onRelease}
              disabled={busy}
            >
              {t("hold.release")}
            </Button>
          )}
        </div>
      )}
    </Card>
  );
}
