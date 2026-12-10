import { createFileRoute } from "@tanstack/react-router";
import { useI18n } from "@/lib/i18n";
import { PageHeader } from "@/components/beko/page-header";
import { GlassCard, Reveal } from "@/components/beko/primitives";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

export const Route = createFileRoute("/faq")({
  head: () => ({
    meta: [
      { title: "FAQ — Beko Travel" },
      {
        name: "description",
        content:
          "Common questions about booking, luggage, date changes and traveling with Beko Travel.",
      },
      { property: "og:url", content: "/faq" },
    ],
    links: [{ rel: "canonical", href: "/faq" }],
  }),
  component: FAQPage,
});

const faqs = [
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
      sq: "Cilat janë mënyrat e pagesës?",
      it: "Quali sono i metodi di pagamento?",
      en: "What payment methods are available?",
      de: "Welche Zahlungsmethoden sind verfügbar?",
    },
    a: {
      sq: "Pranojmë cash, kartë krediti dhe transferta bankare.",
      it: "Accettiamo contanti, carte di credito e bonifici bancari.",
      en: "We accept cash, credit cards and bank transfers.",
      de: "Wir akzeptieren Bargeld, Kreditkarten und Banküberweisungen.",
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
      sq: "A mund të udhëtoj me fëmijë apo kafshë?",
      it: "Posso viaggiare con bambini o animali?",
      en: "Can I travel with children or pets?",
      de: "Kann ich mit Kindern oder Haustieren reisen?",
    },
    a: {
      sq: "Fëmijët janë të mirëpritur. Kafshët, edhe ato të voglat, nuk pranohen.",
      it: "I bambini sono benvenuti. Gli animali, anche di piccola taglia, non sono ammessi.",
      en: "Children are welcome. Pets, including small ones, are not allowed.",
      de: "Kinder sind willkommen. Tiere, auch kleine, sind nicht erlaubt.",
    },
  },
  {
    q: {
      sq: "Çfarë ndodh nëse autobusi vonohet?",
      it: "Cosa succede se l'autobus è in ritardo?",
      en: "What happens if the bus is delayed?",
      de: "Was passiert, wenn der Bus verspätet ist?",
    },
    a: {
      sq: "Ju njoftojmë menjëherë. Vonesat në kufi nuk janë në kontrollin tonë.",
      it: "Vi avvisiamo subito. I ritardi alla frontiera sono fuori dal nostro controllo.",
      en: "We notify you immediately. Border delays are outside our control.",
      de: "Wir benachrichtigen Sie sofort. Verzögerungen an der Grenze liegen außerhalb unserer Kontrolle.",
    },
  },
];

function FAQPage() {
  const { t, lang } = useI18n();
  return (
    <>
      <PageHeader title={t("faq.title")} sub={t("faq.sub")} />
      <section className="mx-auto max-w-3xl px-4 pb-20">
        <Reveal>
          <GlassCard hover={false}>
            <Accordion type="single" collapsible className="w-full">
              {faqs.map((f, i) => (
                <AccordionItem key={i} value={`i${i}`} className="border-border">
                  <AccordionTrigger className="text-left font-semibold hover:text-[var(--cyan)]">
                    {f.q[lang]}
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground">{f.a[lang]}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </GlassCard>
        </Reveal>
      </section>
    </>
  );
}
