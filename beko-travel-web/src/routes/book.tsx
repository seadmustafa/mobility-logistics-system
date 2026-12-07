import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { bookingApi } from "@/lib/booking-api";
import { bookingErrorText } from "@/lib/booking-format";
import { rememberBooking } from "@/lib/booking-session";
import {
  MAX_PASSENGERS,
  ALBANIA_STOPS,
  albaniaStopsFor,
  BOOKABLE_DESTINATIONS,
  resolveForeignStop,
  routeIdFor,
} from "@/lib/booking-data";
import type { Booking, Direction, PassengerDraft } from "@/lib/booking-types";
import { PageHeader } from "@/components/beko/page-header";
import { Reveal } from "@/components/beko/primitives";
import { TripDetailsStep } from "@/components/beko/booking/TripDetailsStep";
import { PassengerDetailsStep } from "@/components/beko/booking/PassengerDetailsStep";
import { ReviewStep } from "@/components/beko/booking/ReviewStep";
import { ConfirmationStep } from "@/components/beko/booking/ConfirmationStep";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/book")({
  validateSearch: (
    search: Record<string, unknown>,
  ): { dest?: string; origin?: string; dir?: "return"; date?: string; pax?: number } => {
    const rawPax = search.pax;
    const pax =
      typeof rawPax === "number" ? rawPax : typeof rawPax === "string" ? Number(rawPax) : NaN;
    return {
      dest: typeof search.dest === "string" ? search.dest : undefined,
      origin: typeof search.origin === "string" ? search.origin : undefined,
      dir: search.dir === "return" ? ("return" as const) : undefined,
      date: typeof search.date === "string" ? search.date : undefined,
      pax: Number.isFinite(pax) && pax >= 1 ? Math.min(MAX_PASSENGERS, Math.floor(pax)) : undefined,
    };
  },
  head: () => ({
    meta: [
      { title: "Book — Beko Travel" },
      {
        name: "description",
        content: "Book your bus trip between Albania and Italy or France in a few guided steps.",
      },
      { property: "og:url", content: "/book" },
    ],
    links: [{ rel: "canonical", href: "/book" }],
  }),
  component: BookPage,
});

function resolveDirection(dir: string | undefined): Direction {
  return dir === "return" ? "RETURN" : "OUTBOUND";
}

function emptyForm(foreignCode = "", albaniaCode = "", passengerCount = 1, date = "") {
  return {
    foreignCode,
    albaniaCode,
    /** Chosen travel day ("YYYY-MM-DD", Albania); the departure of that day is then picked. */
    date,
    tripId: "",
    passengers: Array.from({ length: passengerCount }, () => ({
      fullName: "",
      isMinor: false,
    })) as PassengerDraft[],
    contactEmail: "",
    contactPhone: "",
    notes: "",
  };
}

function BookPage() {
  const { t } = useI18n();
  const search = Route.useSearch();
  const queryClient = useQueryClient();

  // An Albanian stop from the homepage is kept only if the destination's line serves it.
  function validAlbania(code: string | undefined, dest = search.dest) {
    const line = resolveForeignStop(dest)?.country;
    const stops = line ? albaniaStopsFor(line) : ALBANIA_STOPS;
    return code && stops.some((s) => s.code === code) ? code : "";
  }

  // Once a boarding/alighting stop arrives from the homepage search, the wizard
  // treats it as settled — no re-picking it here, only the trip date and passenger
  // details remain editable.
  const originLocked = !!validAlbania(search.origin);

  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState<Direction>(resolveDirection(search.dir));
  const [form, setForm] = useState(() =>
    emptyForm(
      resolveForeignStop(search.dest)?.code,
      validAlbania(search.origin),
      search.pax,
      search.date,
    ),
  );
  const [submitError, setSubmitError] = useState<string>();
  const [result, setResult] = useState<Booking>();

  // A destination link clicked while already on /book (same route match) only
  // changes the search param, it doesn't remount this component — sync manually.
  useEffect(() => {
    const resolved = resolveForeignStop(search.dest);
    if (resolved && resolved.code !== form.foreignCode) {
      setForm(emptyForm(resolved.code, validAlbania(search.origin), search.pax, search.date));
      setDirection(resolveDirection(search.dir));
      setStep(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search.dest, search.origin, search.dir, search.pax, search.date]);

  const destination = resolveForeignStop(form.foreignCode);
  const routeId = destination ? routeIdFor(destination.country, direction) : "";

  const { data: routes = [] } = useQuery({
    queryKey: ["routes"],
    queryFn: () => bookingApi.getRoutes(),
  });
  const { data: stops = [] } = useQuery({
    queryKey: ["stops", routeId],
    queryFn: () => bookingApi.getStops(routeId),
    enabled: !!routeId,
  });
  // Search by the traveller's own stops, so every departure calling at them is offered (also routes that
  // end at the destination). The Albanian stop narrows the search once it is chosen.
  const albaniaName = ALBANIA_STOPS.find((s) => s.code === form.albaniaCode)?.name;
  const tripStops =
    direction === "OUTBOUND"
      ? { fromCity: albaniaName, toCity: destination?.name }
      : { fromCity: destination?.name, toCity: albaniaName };
  const {
    data: trips = [],
    isLoading: tripsLoading,
    isError: tripsError,
  } = useQuery({
    queryKey: ["trips", routeId, tripStops.fromCity ?? "", tripStops.toCity ?? ""],
    queryFn: ({ signal }) => bookingApi.getTrips(routeId, tripStops, signal),
    enabled: !!routeId,
    staleTime: 30_000,
  });

  const passengerCount = form.passengers.length;

  /** The departure of a day: picked automatically when there is exactly one with room for the group. */
  function departureOn(day: string): string {
    const open = trips.filter(
      (tr) => tr.serviceDate === day && tr.capacityRemaining >= passengerCount,
    );
    return open.length === 1 ? open[0].id : "";
  }

  function selectDate(day: string) {
    setForm((f) => ({ ...f, date: day, tripId: departureOn(day) }));
  }

  // Keep the chosen day and departure in step with the loaded departures: start on the homepage's date (or
  // the first day with room), and re-pick the departure when the list changes (e.g. another boarding stop).
  useEffect(() => {
    if (trips.length === 0) return;
    const day =
      form.date ||
      trips.find((tr) => tr.capacityRemaining >= passengerCount)?.serviceDate ||
      trips[0].serviceDate;
    const current = trips.find((tr) => tr.id === form.tripId && tr.serviceDate === day);
    if (day !== form.date || !current) {
      setForm((f) => ({ ...f, date: day, tripId: current ? current.id : departureOn(day) }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trips, form.date, form.tripId, passengerCount]);

  const submitMutation = useMutation({
    mutationFn: () =>
      bookingApi.createBooking({
        tripId: form.tripId,
        boardingCity: originStop?.name ?? "",
        dropOffCity: destinationStop?.name ?? "",
        passengers: form.passengers,
        contactEmail: form.contactEmail || undefined,
        contactPhone: form.contactPhone,
        notes: form.notes || undefined,
      }),
    onSuccess: (booking) => {
      setSubmitError(undefined);
      setResult(booking);
      rememberBooking(booking.reservationNumber, form.contactPhone);
      queryClient.invalidateQueries({ queryKey: ["trips"] });
      setStep(3);
    },
    onError: (err: unknown) => {
      setSubmitError(bookingErrorText(err, t));
      // Availability changed under us: show the fresh seat counts.
      queryClient.invalidateQueries({ queryKey: ["trips"] });
    },
  });

  function resetWizard() {
    setForm(emptyForm());
    setDirection("OUTBOUND");
    setResult(undefined);
    setSubmitError(undefined);
    setStep(0);
  }

  const route = routes.find((r) => r.id === routeId);
  const trip = trips.find((tr) => tr.id === form.tripId);
  const foreignStop = stops.find((s) => s.code === form.foreignCode);
  const albaniaStop = stops.find((s) => s.code === form.albaniaCode);
  const albaniaStops = stops.filter((s) => s.country === "AL");
  const originStop = direction === "OUTBOUND" ? albaniaStop : foreignStop;
  const destinationStop = direction === "OUTBOUND" ? foreignStop : albaniaStop;

  const steps = [t("wizard.steps.trip"), t("wizard.steps.passengers"), t("wizard.steps.review")];

  // Guard against landing on a step whose prerequisite data is missing (e.g. a
  // refresh mid-flow, where in-memory trip/stop selections don't survive).
  useEffect(() => {
    if (step === 3 && !result) setStep(0);
    else if ((step === 1 || step === 2) && !(trip && originStop && destinationStop)) setStep(0);
  }, [step, trip, originStop, destinationStop, result]);

  return (
    <>
      <PageHeader title={t("book.title")} sub={t("book.sub")} />
      <section className="mx-auto max-w-2xl px-4 pb-20">
        <Reveal>
          {step < 3 && (
            <div className="mb-8 flex items-center justify-between">
              {steps.map((label, i) => (
                <div key={i} className="flex flex-1 items-center">
                  <div
                    className={cn(
                      "grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-bold transition",
                      i <= step
                        ? "glow-primary bg-[var(--cyan)] text-[oklch(0.14_0.03_260)]"
                        : "bg-accent text-muted-foreground",
                    )}
                  >
                    {i + 1}
                  </div>
                  <div
                    className={cn(
                      "ml-2 hidden text-xs font-medium sm:block",
                      i === step ? "text-foreground" : "text-muted-foreground",
                    )}
                  >
                    {label}
                  </div>
                  {i < steps.length - 1 && (
                    <div
                      className={cn(
                        "mx-2 h-px flex-1",
                        i < step ? "bg-[var(--cyan)]" : "bg-border",
                      )}
                    />
                  )}
                </div>
              ))}
            </div>
          )}

          {step === 0 && (
            <TripDetailsStep
              direction={direction}
              destination={destination}
              destinations={BOOKABLE_DESTINATIONS}
              onChooseDestination={(dest) => {
                setForm((f) => emptyForm(dest.code, "", f.passengers.length, f.date));
                setDirection("OUTBOUND");
              }}
              trips={trips}
              tripsLoading={tripsLoading}
              tripsError={tripsError}
              passengerCount={passengerCount}
              selectedDate={form.date}
              onSelectDate={selectDate}
              tripId={form.tripId}
              onTripIdChange={(tripId) => setForm((f) => ({ ...f, tripId }))}
              albaniaStops={albaniaStops}
              albaniaCode={form.albaniaCode}
              albaniaLocked={originLocked}
              onAlbaniaChange={(albaniaCode) => setForm((f) => ({ ...f, albaniaCode }))}
              onNext={() => setStep(1)}
            />
          )}

          {step === 1 && (
            <PassengerDetailsStep
              passengers={form.passengers}
              maxPassengers={Math.min(MAX_PASSENGERS, trip?.capacityRemaining ?? MAX_PASSENGERS)}
              onPassengersChange={(passengers) => setForm((f) => ({ ...f, passengers }))}
              contactEmail={form.contactEmail}
              onContactEmailChange={(contactEmail) => setForm((f) => ({ ...f, contactEmail }))}
              contactPhone={form.contactPhone}
              onContactPhoneChange={(contactPhone) => setForm((f) => ({ ...f, contactPhone }))}
              notes={form.notes}
              onNotesChange={(notes) => setForm((f) => ({ ...f, notes }))}
              onBack={() => setStep(0)}
              onNext={() => setStep(2)}
            />
          )}

          {step === 2 && route && trip && originStop && destinationStop && (
            <ReviewStep
              route={route}
              trip={trip}
              originStop={originStop}
              destinationStop={destinationStop}
              passengers={form.passengers}
              contactEmail={form.contactEmail}
              contactPhone={form.contactPhone}
              notes={form.notes}
              onEditStep={(s) => setStep(s)}
              onBack={() => setStep(1)}
              onSubmit={() => submitMutation.mutate()}
              submitting={submitMutation.isPending}
              error={submitError}
            />
          )}

          {step === 3 && result && (
            <ConfirmationStep booking={result} onBookAnother={resetWizard} />
          )}
        </Reveal>
      </section>
    </>
  );
}
