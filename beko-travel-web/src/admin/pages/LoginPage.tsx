import { BusFront } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate, type Location } from "react-router-dom";
import { PATHS } from "@admin/constants/routes";
import { LoginForm } from "@admin/features/auth/LoginForm";

export default function LoginPage() {
  const { t } = useTranslation(["auth", "common"]);
  const navigate = useNavigate();
  const location = useLocation();
  // Back to where the user was going, query included (e.g. /check-in?qr=… from a ticket's QR code).
  const target = (location.state as { from?: Location } | null)?.from;
  const from = target ? `${target.pathname}${target.search ?? ""}` : PATHS.dashboard;

  return (
    <div className="auth-card">
      <div className="auth-brand">
        <BusFront size={32} aria-hidden="true" />
        <h1>{t("common:appName")}</h1>
        <p className="muted">{t("subtitle")}</p>
      </div>
      <LoginForm
        onSuccess={() =>
          navigate(from.startsWith(PATHS.login) ? PATHS.dashboard : from, { replace: true })
        }
      />
    </div>
  );
}
