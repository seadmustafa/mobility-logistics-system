import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useI18n } from "@/lib/i18n";
import { bookingApi } from "@/lib/booking-api";
import { formatDate, formatTime } from "@/lib/booking-format";
import { ROUTES, routeLabelLang } from "@/lib/booking-data";
import { PageHeader } from "@/components/beko/page-header";
import { GlassCard, Reveal } from "@/components/beko/primitives";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/schedule")({
  head: () => ({
    meta: [
      { title: "Schedule — Beko Travel" },
      {
        name: "description",
        content:
          "Upcoming departures for Beko Travel's Albania ↔ Italy and Albania ↔ France lines.",
      },
      { property: "og:url", content: "/schedule" },
    ],
    links: [{ rel: "canonical", href: "/schedule" }],
  }),
  component: SchedulePage,
});

function SchedulePage() {
  const { t, lang } = useI18n();
  const {
    data: tripsByRoute = {},
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["schedule-trips"],
    queryFn: async ({ signal }) => {
      const entries = await Promise.all(
        ROUTES.map(
          async (r) => [r.id, await bookingApi.getTrips(r.id, undefined, signal)] as const,
        ),
      );
      return Object.fromEntries(entries);
    },
    staleTime: 60_000,
  });

  return (
    <>
      <PageHeader title={t("schedule.title")} sub={t("schedule.sub")} />
      <section className="mx-auto max-w-5xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="grid gap-5 sm:grid-cols-2">
          {ROUTES.map((r, i) => {
            const trips = tripsByRoute[r.id] ?? [];
            return (
              <Reveal key={r.id} delay={i * 0.05}>
                <GlassCard hover={false}>
                  <h3 className="font-semibold text-[var(--cyan)]">
                    {r.label[routeLabelLang(lang)]}
                  </h3>
                  {isLoading ? (
                    <p className="mt-3 text-sm text-muted-foreground">{t("wizard.trip.loading")}</p>
                  ) : isError ? (
                    <p className="mt-3 text-sm text-destructive">{t("wizard.trip.loadError")}</p>
                  ) : trips.length === 0 ? (
                    <p className="mt-3 text-sm text-muted-foreground">{t("wizard.trip.noDates")}</p>
                  ) : (
                    <div className="mt-3 grid gap-2">
                      {trips.slice(0, 8).map((tr) => {
                        const full = tr.capacityRemaining <= 0;
                        const limited = !full && tr.capacityRemaining <= 12;
                        return (
                          <div
                            key={tr.id}
                            className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm"
                          >
                            <span>
                              {formatDate(tr.departureTime, lang)} ·{" "}
                              {formatTime(tr.departureTime, lang)}
                            </span>
                            <span
                              className={cn(
                                "text-xs font-semibold",
                                full && "text-destructive",
                                limited && "text-[var(--amber)]",
                                !full && !limited && "text-[var(--cyan)]",
                              )}
                            >
                              {full
                                ? t("wizard.trip.full")
                                : limited
                                  ? t("wizard.trip.limited")
                                  : `${tr.capacityRemaining} ${t("wizard.trip.seatsLeft")}`}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </GlassCard>
              </Reveal>
            );
          })}
        </div>
      </section>
    </>
  );
}
