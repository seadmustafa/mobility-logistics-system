import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  Shield,
  Clock,
  Wifi,
  Tag,
  ArrowRight,
  MapPin,
  Bus,
  ArrowLeftRight,
  Calendar,
  Users,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import { ALBANIA_STOPS, BOOKABLE_DESTINATIONS, albaniaStopsFor } from "@/lib/booking-data";

/** A stop abroad (Italy or France line) rather than in Albania. */
function isAbroad(code: string) {
  return BOOKABLE_DESTINATIONS.some((d) => d.code === code);
}

/** The other end of the lines serving `code`, as { code, name, country }. */
function destinationsFrom(code: string): { code: string; name: string; country: string }[] {
  const abroad = BOOKABLE_DESTINATIONS.find((d) => d.code === code);
  if (abroad) return albaniaStopsFor(abroad.country);
  return BOOKABLE_DESTINATIONS.filter((d) =>
    albaniaStopsFor(d.country).some((s) => s.code === code),
  );
}
import {
  GlassCard,
  Reveal,
  AnimatedCounter,
  LogisticsMap,
  TravelPostcardCarousel,
} from "@/components/beko/primitives";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Beko Travel — Autobus Shqipëri ↔ Itali" },
      {
        name: "description",
        content:
          "Smart mobility between Albania, Italy and France. Daily bus connections, comfort, safety and fair prices.",
      },
      { property: "og:title", content: "Beko Travel — Smart bus mobility Albania ↔ Italy" },
      { property: "og:url", content: "/" },
    ],
    links: [{ rel: "canonical", href: "/" }],
  }),
  component: Home,
});

function Home() {
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  // "From" lists every city (Albania, Italy, France); "To" then offers the other end of the lines that serve it:
  // the stops abroad for an Albanian city, the Albanian stops of that line for a city abroad.
  const [from, setFrom] = useState(ALBANIA_STOPS[0].code);
  const [toChoice, setTo] = useState(BOOKABLE_DESTINATIONS[0].code);
  const toOptions = destinationsFrom(from);
  const to = toOptions.some((s) => s.code === toChoice) ? toChoice : toOptions[0].code;
  const fromAbroad = isAbroad(from);
  const dest = fromAbroad ? from : to;
  const origin = fromAbroad ? to : from;
  const [turns, setTurns] = useState(0);
  const swap = () => {
    setFrom(to);
    setTo(from);
    setTurns((n) => n + 1);
  };
  const [date, setDate] = useState("");
  const [passengers, setPassengers] = useState(1);
  const [searching, setSearching] = useState(false);
  const todayIso = new Date().toISOString().slice(0, 10);
  const canSearch = date >= todayIso;

  function handleSearch() {
    if (!canSearch) return;
    setSearching(true);
    setTimeout(
      () =>
        navigate({
          to: "/book",
          search: {
            dest,
            origin,
            dir: fromAbroad ? "return" : undefined,
            date,
            pax: passengers > 1 ? passengers : undefined,
          },
        }),
      900,
    );
  }

  const homeFaqs = [
    {
      q: {
        sq: "Si mund të rezervoj një biletë?",
        it: "Come posso prenotare un biglietto?",
        en: "How do I book a ticket?",
        de: "Wie buche ich ein Ticket?",
      },
      a: {
        sq: "Mund të rezervoni online nga faqja jonë, përmes WhatsApp ose duke na telefonuar drejtpërdrejt.",
        it: "Puoi prenotare online dal nostro sito, via WhatsApp o chiamandoci direttamente.",
        en: "You can book online from our website, via WhatsApp, or by calling us directly.",
        de: "Sie können online über unsere Website, per WhatsApp oder telefonisch buchen.",
      },
    },
    {
      q: {
        sq: "Sa bagazh mund të marr?",
        it: "Quanto bagaglio posso portare?",
        en: "How much luggage can I bring?",
        de: "Wie viel Gepäck darf ich mitnehmen?",
      },
      a: {
        sq: "1 valixhe deri 20 kg dhe 1 bagazh dore falas.",
        it: "1 valigia fino a 20 kg e 1 bagaglio a mano gratuiti.",
        en: "1 suitcase up to 20 kg and 1 cabin bag, free of charge.",
        de: "1 Koffer bis 20 kg und 1 Handgepäckstück kostenlos.",
      },
    },
    {
      q: {
        sq: "A mund të anuloj rezervimin tim?",
        it: "Posso cancellare la mia prenotazione?",
        en: "Can I cancel my reservation?",
        de: "Kann ich meine Reservierung stornieren?",
      },
      a: {
        sq: "Jo, rezervimi nuk mund të anulohet. Mund të ndryshoni vetëm datën e udhëtimit, duke na njoftuar të paktën 2 ditë (48 orë) para nisjes. Shihni politikën e anulimit.",
        it: "No, la prenotazione non può essere annullata. Puoi solo cambiare la data del viaggio, avvisandoci almeno 2 giorni (48 ore) prima della partenza. Vedi la politica di cancellazione.",
        en: "No, bookings cannot be cancelled. You can only change the travel date, and you need to tell us at least 2 days (48 hours) before departure. See the cancellation policy.",
        de: "Nein, Buchungen können nicht storniert werden. Sie können nur das Reisedatum ändern und müssen uns mindestens 2 Tage (48 Stunden) vor der Abfahrt Bescheid geben. Siehe Stornierungsbedingungen.",
      },
    },
  ];

  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 mesh-bg" />
        <div className="absolute inset-0 grid-bg opacity-60" />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-background pointer-events-none" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-16 pb-24 lg:pt-24 lg:pb-32">
          <div className="grid lg:grid-cols-2 gap-10 items-center">
            <Reveal>
              <div className="inline-flex items-center gap-2 glass rounded-full px-3 py-1 text-xs font-medium mb-6">
                <span className="h-2 w-2 rounded-full bg-[var(--cyan)] animate-pulse" />
                {t("hero.tag")}
              </div>
              <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl font-bold leading-[1.05] tracking-tight">
                {t("hero.title").split(",")[0]},
                <br />
                <span className="text-gradient">{t("hero.title").split(",")[1]?.trim()}</span>
              </h1>
              <p className="mt-6 text-lg text-muted-foreground max-w-xl">{t("hero.sub")}</p>
              <p className="mt-3 text-sm text-muted-foreground/70 max-w-xl">{t("hero.routes")}</p>
            </Reveal>
            <Reveal delay={0.15} className="hidden lg:block">
              <div className="relative aspect-[2/1]">
                <LogisticsMap />
              </div>
            </Reveal>
          </div>

          {/* Reservation panel */}
          <Reveal delay={0.2}>
            <GlassCard hover={false} className="mx-auto mt-10 max-w-4xl p-4 sm:p-6">
              <fieldset disabled={searching} className="contents">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-center">
                  <div className="w-full lg:w-[180px]">
                    <Field label={t("hero.from")} icon={<MapPin className="h-4 w-4" />}>
                      <select
                        value={from}
                        onChange={(e) => setFrom(e.target.value)}
                        className="w-full bg-transparent outline-none text-sm"
                      >
                        <optgroup label={t("country.albania")} className="bg-card">
                          {ALBANIA_STOPS.map((s) => (
                            <option key={s.code} value={s.code} className="bg-card">
                              {s.name}
                            </option>
                          ))}
                        </optgroup>
                        <optgroup label={t("country.italy")} className="bg-card">
                          {BOOKABLE_DESTINATIONS.filter((d) => d.country === "IT").map((d) => (
                            <option key={d.code} value={d.code} className="bg-card">
                              {d.name}
                            </option>
                          ))}
                        </optgroup>
                        <optgroup label={t("country.france")} className="bg-card">
                          {BOOKABLE_DESTINATIONS.filter((d) => d.country === "FR").map((d) => (
                            <option key={d.code} value={d.code} className="bg-card">
                              {d.name}
                            </option>
                          ))}
                        </optgroup>
                      </select>
                    </Field>
                  </div>

                  <motion.button
                    type="button"
                    onClick={swap}
                    aria-label={t("hero.swap")}
                    animate={{ rotate: turns * 180 }}
                    transition={{ duration: 0.3 }}
                    className="grid h-10 w-10 shrink-0 self-center place-items-center rounded-full glass hover:text-[var(--cyan)] hover:[box-shadow:var(--glow-primary)] transition lg:mb-2 lg:self-auto"
                  >
                    <ArrowLeftRight className="h-4 w-4" />
                  </motion.button>

                  <div className="w-full lg:w-[180px]">
                    <Field label={t("hero.to")} icon={<MapPin className="h-4 w-4" />}>
                      <select
                        value={to}
                        onChange={(e) => setTo(e.target.value)}
                        className="w-full bg-transparent outline-none text-sm"
                      >
                        {fromAbroad ? (
                          <optgroup label={t("country.albania")} className="bg-card">
                            {toOptions.map((s) => (
                              <option key={s.code} value={s.code} className="bg-card">
                                {s.name}
                              </option>
                            ))}
                          </optgroup>
                        ) : (
                          (["IT", "FR"] as const)
                            .filter((c) => toOptions.some((d) => d.country === c))
                            .map((c) => (
                              <optgroup
                                key={c}
                                label={t(c === "IT" ? "country.italy" : "country.france")}
                                className="bg-card"
                              >
                                {toOptions
                                  .filter((d) => d.country === c)
                                  .map((d) => (
                                    <option key={d.code} value={d.code} className="bg-card">
                                      {d.name}
                                    </option>
                                  ))}
                              </optgroup>
                            ))
                        )}
                      </select>
                    </Field>
                  </div>

                  <div className="w-full lg:w-[150px]">
                    <Field label={t("hero.date")} icon={<Calendar className="h-4 w-4" />}>
                      <input
                        type="date"
                        required
                        min={todayIso}
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="w-full bg-transparent outline-none text-sm"
                      />
                    </Field>
                  </div>

                  <div className="w-full lg:w-[130px]">
                    <Field label={t("hero.passengers")} icon={<Users className="h-4 w-4" />}>
                      <input
                        type="number"
                        required
                        min={1}
                        max={20}
                        value={passengers}
                        onChange={(e) =>
                          setPassengers(Math.min(20, Math.max(1, Number(e.target.value) || 1)))
                        }
                        className="w-full bg-transparent outline-none text-sm"
                      />
                    </Field>
                  </div>

                  <button
                    type="button"
                    onClick={handleSearch}
                    disabled={!canSearch}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--cyan)] px-5 py-3 font-semibold text-[oklch(0.14_0.03_260)] transition hover:[box-shadow:var(--glow-primary)] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:shadow-none lg:w-auto lg:shrink-0"
                  >
                    {t("cta.search")} <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
                {!date && (
                  <p className="mt-2 text-center text-xs text-[var(--amber)] lg:text-left">
                    {t("hero.dateRequired")}
                  </p>
                )}
              </fieldset>
            </GlassCard>
          </Reveal>
        </div>
      </section>

      {/* DESTINATIONS CAROUSEL */}
      <div className="relative">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--cyan)] to-transparent opacity-40" />
        <TravelPostcardCarousel />
      </div>

      {/* WHY */}
      <section className="py-20 relative">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <h2 className="text-3xl sm:text-4xl font-bold text-center">{t("why.title")}</h2>
          </Reveal>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: Wifi, k: "comfort" },
              { icon: Shield, k: "safety" },
              { icon: Clock, k: "punctual" },
              { icon: Tag, k: "price" },
            ].map(({ icon: Icon, k }, i) => (
              <Reveal key={k} delay={i * 0.08}>
                <GlassCard className="h-full">
                  <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-[var(--cyan)] to-[var(--violet)] grid place-items-center mb-4">
                    <Icon className="h-5 w-5 text-white" />
                  </div>
                  <h3 className="font-semibold mb-2">{t(`why.${k}.t`)}</h3>
                  <p className="text-sm text-muted-foreground">{t(`why.${k}.d`)}</p>
                </GlassCard>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* STATS */}
      <section className="py-20 relative">
        <div className="absolute inset-0 mesh-bg opacity-30" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 grid-cols-2 lg:grid-cols-4">
            {[
              { n: 1, s: "+", k: "stats.years" },
              { n: 1000, s: "+", k: "stats.passengers" },
              { n: 8, s: "", k: "stats.routes" },
              { n: 2, s: "", k: "stats.fleet" },
            ].map((s, i) => (
              <Reveal key={s.k} delay={i * 0.08}>
                <div className="text-center">
                  <div className="text-4xl sm:text-5xl font-display font-bold text-gradient">
                    <AnimatedCounter to={s.n} suffix={s.s} />
                  </div>
                  <div className="text-sm text-muted-foreground mt-2">{t(s.k)}</div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <h2 className="text-3xl sm:text-4xl font-bold text-center mb-3">{t("faq.title")}</h2>
            <p className="text-center text-muted-foreground mb-12">{t("faq.sub")}</p>
          </Reveal>
          <div className="grid gap-5 md:grid-cols-3">
            {homeFaqs.map((f, i) => (
              <Reveal key={i} delay={i * 0.08}>
                <GlassCard>
                  <p className="font-semibold mb-3 leading-snug">{f.q[lang]}</p>
                  <p className="text-sm text-muted-foreground leading-relaxed">{f.a[lang]}</p>
                </GlassCard>
              </Reveal>
            ))}
          </div>
          <Reveal delay={0.25}>
            <div className="mt-10 text-center">
              <Link
                to="/faq"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-border text-sm font-medium hover:bg-accent transition"
              >
                {t("nav.faq")} <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="relative overflow-hidden rounded-3xl p-10 sm:p-16 text-center mesh-bg">
              <div className="absolute inset-0 grid-bg opacity-50" />
              <div className="relative">
                <h2 className="text-3xl sm:text-5xl font-bold">{t("hero.title")}</h2>
                <p className="mt-4 text-muted-foreground max-w-xl mx-auto">{t("hero.sub")}</p>
                <Link
                  to="/book"
                  className="mt-8 inline-flex items-center gap-2 px-8 py-4 rounded-xl bg-[var(--amber)] text-[oklch(0.18_0.03_30)] font-bold glow-amber hover:scale-[1.02] transition"
                >
                  {t("cta.bookNow")} <ArrowRight className="h-5 w-5" />
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <AnimatePresence>
        {searching && <SearchOverlay label={t("hero.searching")} />}
      </AnimatePresence>
    </>
  );
}

function Field({
  label,
  icon,
  children,
}: {
  label: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <label className="block rounded-xl bg-background/40 border border-border px-3 py-2 focus-within:border-[var(--cyan)] transition">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
        {icon}
        {label}
      </div>
      <div className="mt-0.5">{children}</div>
    </label>
  );
}

function SearchOverlay({ label }: { label: string }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="fixed inset-0 z-[100] grid place-items-center bg-background/80 backdrop-blur-sm"
    >
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.05 }}
        className="glass rounded-2xl px-8 py-8 text-center"
      >
        <div className="relative mx-auto h-8 w-64">
          <div className="absolute inset-x-2 top-1/2 -translate-y-1/2 border-t border-dashed border-border" />
          <motion.div
            className="absolute top-1/2 -translate-y-1/2"
            animate={{ left: ["0%", "92%"] }}
            transition={{ duration: 1.1, repeat: Infinity, ease: "easeInOut" }}
          >
            <Bus className="h-7 w-7 text-[var(--cyan)]" />
          </motion.div>
        </div>
        <p className="mt-4 text-sm text-muted-foreground">{label}</p>
      </motion.div>
    </motion.div>
  );
}
