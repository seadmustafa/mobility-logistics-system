import { MapPinOff } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { EmptyState } from "@admin/components/feedback/EmptyState";
import { PATHS } from "@admin/constants/routes";

export default function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <EmptyState
      icon={<MapPinOff size={28} />}
      title={t("states.notFoundTitle")}
      description={t("states.notFoundDescription")}
      action={
        <Link className="btn btn-primary btn-md" to={PATHS.dashboard}>
          {t("actions.backToDashboard")}
        </Link>
      }
    />
  );
}
