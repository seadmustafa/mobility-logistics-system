import { ArrowLeft } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router-dom";
import { QueryState } from "@admin/components/feedback/QueryState";
import { Skeleton } from "@admin/components/ui/Skeleton";
import { PATHS } from "@admin/constants/routes";
import { PermissionGuard } from "@admin/features/auth/guards";
import { JourneyDetailsCard } from "@admin/features/journeys/JourneyDetailsCard";
import { useJourney } from "@admin/features/journeys/queries";
import { BookingFlow } from "@admin/features/reservations/BookingFlow";

export default function JourneyDetailsPage() {
  const { id = "" } = useParams();
  const { t } = useTranslation("journeys");
  const query = useJourney(id);
  return (
    <div className="stack">
      <Link to={PATHS.journeys} className="back-link">
        <ArrowLeft size={16} aria-hidden="true" /> {t("backToSearch")}
      </Link>
      <QueryState query={query} loading={<Skeleton height={260} radius={12} />}>
        {(journey) => (
          <>
            <JourneyDetailsCard journey={journey} />
            <PermissionGuard permissions={["RESERVATION_CREATE"]}>
              <BookingFlow key={journey.id} journey={journey} />
            </PermissionGuard>
          </>
        )}
      </QueryState>
    </div>
  );
}
