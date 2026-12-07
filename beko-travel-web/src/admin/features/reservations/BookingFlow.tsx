import { useMemo, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { QueryState } from "@admin/components/feedback/QueryState";
import { Button } from "@admin/components/ui/Button";
import { Skeleton } from "@admin/components/ui/Skeleton";
import { toast } from "@admin/components/feedback/toastStore";
import { PATHS } from "@admin/constants/routes";
import { useAuth } from "@admin/features/auth/useAuth";
import { SeatMap } from "@admin/features/journeys/SeatMap";
import { useJourneySeats } from "@admin/features/journeys/queries";
import { hasErrorCode, isApiError } from "@admin/services/api/ApiError";
import type { JourneyDetails, JourneySeat, Reservation } from "@admin/types/api";
import { errorMessage } from "@admin/utils/errors";
import { PassengerForm, type PassengerValues } from "./PassengerForm";
import { ReservationSummary } from "./ReservationSummary";
import { StepIndicator, type BookingStep } from "./StepIndicator";
import { useCreateReservation } from "./queries";

const MAX_SEATS = 10;

const emptyPassenger: PassengerValues = { firstName: "", lastName: "", email: "", phone: "" };

/**
 * Seats → passengers → summary → confirmation, on one page. A confirmation is only shown from a
 * successful API response; on SEAT_ALREADY_RESERVED the seat map is refreshed and the user picks again.
 */
export function BookingFlow({ journey }: { journey: JourneyDetails }) {
  const { t } = useTranslation(["reservations", "journeys", "common"]);
  const { user } = useAuth();
  const seatsQuery = useJourneySeats(journey.id);
  const createReservation = useCreateReservation();

  const [step, setStep] = useState<BookingStep>("seats");
  const [selected, setSelected] = useState<JourneySeat[]>([]);
  const [passengers, setPassengers] = useState<PassengerValues[]>([]);
  const [conflict, setConflict] = useState<string | null>(null);
  const [created, setCreated] = useState<Reservation | null>(null);

  const bookable = journey.status === "SCHEDULED" || journey.status === "BOARDING";

  const toggleSeat = (seat: JourneySeat) => {
    setConflict(null);
    setSelected((current) =>
      current.some((s) => s.seatId === seat.seatId)
        ? current.filter((s) => s.seatId !== seat.seatId)
        : [...current, seat].slice(0, MAX_SEATS),
    );
  };

  const passengerDefaults = useMemo(
    () =>
      selected.map((_, i) => {
        if (passengers[i]) return passengers[i];
        if (i === 0 && user?.roles.includes("USER")) {
          return {
            ...emptyPassenger,
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
          };
        }
        return emptyPassenger;
      }),
    [selected, passengers, user],
  );

  const confirm = () => {
    createReservation.mutate(
      {
        journeyId: journey.id,
        seatIds: selected.map((s) => s.seatId),
        passengers: passengers.map((p) => ({
          firstName: p.firstName.trim(),
          lastName: p.lastName.trim(),
          email: p.email || undefined,
          phone: p.phone || undefined,
        })),
      },
      {
        onSuccess: (reservation) => {
          setCreated(reservation);
          setStep("done");
          toast.success(t("createdToast", { number: reservation.reservationNumber }));
        },
        onError: async (error) => {
          if (hasErrorCode(error, "SEAT_ALREADY_RESERVED")) {
            const taken = isApiError(error)
              ? error.details.map((d) => d.message).filter(Boolean)
              : [];
            setConflict(
              taken.length > 0
                ? t("seatConflictNamed", { seats: taken.join(", ") })
                : t("errors:SEAT_ALREADY_RESERVED"),
            );
            const refreshed = await seatsQuery.refetch();
            const stillFree = new Set(
              (refreshed.data?.seats ?? [])
                .filter((s) => s.status === "AVAILABLE")
                .map((s) => s.seatId),
            );
            setSelected((current) => current.filter((s) => stillFree.has(s.seatId)));
            setStep("seats");
          } else {
            toast.error(errorMessage(error, t));
          }
        },
      },
    );
  };

  if (!bookable) {
    return <div className="alert alert-info">{t("journeys:notBookable")}</div>;
  }

  if (step === "done" && created) {
    return (
      <section className="card card-padded confirmation" aria-live="polite">
        <CheckCircle2 size={40} className="text-success" aria-hidden="true" />
        <h2>{t("confirmedTitle")}</h2>
        <p>
          {t("reservationNumberLabel")}{" "}
          <strong className="mono">{created.reservationNumber}</strong>
        </p>
        <div className="row">
          <Link className="btn btn-primary btn-md" to={`${PATHS.reservation(created.id)}#ticket`}>
            {t("viewTicket")}
          </Link>
          <Link className="btn btn-secondary btn-md" to={PATHS.reservations}>
            {t("myReservations")}
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="stack" aria-labelledby="booking-title">
      <h2 id="booking-title">{t("bookTitle")}</h2>
      <StepIndicator current={step} />
      {conflict && (
        <div className="alert alert-warning" role="alert">
          <strong>{conflict}</strong> {t("selectAnotherSeat")}
        </div>
      )}

      {step === "seats" && (
        <QueryState query={seatsQuery} loading={<Skeleton height={320} radius={12} />}>
          {(map) => (
            <div className="stack">
              <SeatMap
                seats={map.seats}
                selectedIds={selected.map((s) => s.seatId)}
                onToggle={toggleSeat}
                maxSelectable={MAX_SEATS}
              />
              <div className="row-between booking-bar">
                <p aria-live="polite">
                  {selected.length > 0
                    ? t("selectedSeats", {
                        seats: selected.map((s) => s.seatNumber).join(", "),
                        count: selected.length,
                      })
                    : t("noSeatSelected")}
                </p>
                <Button disabled={selected.length === 0} onClick={() => setStep("passengers")}>
                  {t("continueToPassengers")}
                </Button>
              </div>
            </div>
          )}
        </QueryState>
      )}

      {step === "passengers" && (
        <PassengerForm
          seatNumbers={selected.map((s) => s.seatNumber)}
          defaultValues={passengerDefaults}
          onBack={() => setStep("seats")}
          onSubmit={(values) => {
            setPassengers(values);
            setStep("summary");
          }}
        />
      )}

      {step === "summary" && (
        <ReservationSummary
          summary={{
            origin: journey.route.origin,
            destination: journey.route.destination,
            departureTime: journey.departureTime,
            arrivalTime: journey.arrivalTime,
            price: journey.price,
            currency: journey.currency,
            assignments: passengers.map((p, i) => ({
              passenger: p,
              seatNumber: selected[i]?.seatNumber ?? "",
            })),
          }}
          submitting={createReservation.isPending}
          onBack={() => setStep("passengers")}
          onConfirm={confirm}
        />
      )}
    </section>
  );
}
