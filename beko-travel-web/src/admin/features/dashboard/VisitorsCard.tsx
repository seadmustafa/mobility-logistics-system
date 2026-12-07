import { useTranslation } from "react-i18next";
import { Card } from "@admin/components/ui/Card";
import { QueryState } from "@admin/components/feedback/QueryState";
import { useVisitorReport } from "@admin/features/reports/queries";
import { useLocale } from "@admin/hooks/useLocale";
import type { VisitorReport } from "@admin/types/api";

/** "AL" → 🇦🇱 */
function flag(code: string): string {
  return String.fromCodePoint(
    ...[...code.toUpperCase()].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65),
  );
}

function countryName(code: string | null, locale: string, unknown: string): string {
  if (!code) return unknown;
  try {
    return new Intl.DisplayNames([locale], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

function weekday(iso: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    weekday: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${iso}T12:00:00Z`));
}

function VisitorStats({ report }: { report: VisitorReport }) {
  const { t } = useTranslation("dashboard");
  const fmt = useLocale();
  const sum10 = report.lastDays.reduce(
    (a, d) => ({ visitors: a.visitors + d.visitors, pageViews: a.pageViews + d.pageViews }),
    { visitors: 0, pageViews: 0 },
  );
  const max = Math.max(1, ...report.lastDays.map((d) => d.visitors));
  const totalCountry = report.countries.reduce((a, c) => a + c.visitors, 0) || 1;
  const periods = [
    { key: "today", value: report.today },
    { key: "last10", value: sum10 },
    { key: "last30", value: report.last30Days },
  ];

  return (
    <div className="stack">
      <div className="visits-periods">
        {periods.map((p) => (
          <div key={p.key} className="visits-period">
            <p className="muted small">{t(`visits.${p.key}`)}</p>
            <p className="stat-value" data-testid={`visits-${p.key}`}>
              {fmt.number(p.value.visitors)}
            </p>
            <p className="muted small">
              {t("visits.visitors")} · {fmt.number(p.value.pageViews)} {t("visits.pageViews")}
            </p>
          </div>
        ))}
      </div>

      <figure className="visits-chart" aria-label={t("visits.chart")}>
        {report.lastDays.map((d) => (
          <div
            key={d.date}
            className="visits-col"
            title={`${d.date}: ${d.visitors} · ${d.pageViews}`}
          >
            <span className="visits-num small">{d.visitors}</span>
            <span
              className="visits-bar"
              style={{ height: `${Math.max(2, (d.visitors / max) * 100)}%` }}
            />
            <span className="muted small">{weekday(d.date, fmt.locale)}</span>
          </div>
        ))}
      </figure>

      <div className="visits-lists">
        <div>
          <h3 className="small">{t("visits.countries")}</h3>
          <ul className="bar-list">
            {report.countries.slice(0, 8).map((c) => (
              <li key={c.country ?? "unknown"}>
                <div className="row-between small">
                  <span>
                    {c.country ? `${flag(c.country)} ` : ""}
                    {countryName(c.country, fmt.locale, t("visits.unknown"))}
                  </span>
                  <span>{fmt.number(c.visitors)}</span>
                </div>
                <div className="bar" aria-hidden="true">
                  <span style={{ width: `${(c.visitors / totalCountry) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="small">{t("visits.pages")}</h3>
          <ul className="plain-list small">
            {report.topPages.map((p) => (
              <li key={p.path} className="row-between">
                <code>{p.path}</code>
                <span>{fmt.number(p.views)}</span>
              </li>
            ))}
          </ul>
          <h3 className="small" style={{ marginTop: "var(--space-4)" }}>
            {t("visits.devices")}
          </h3>
          <ul className="plain-list small">
            {report.devices.map((d) => (
              <li key={d.device} className="row-between">
                <span>{t(`visits.${d.device}`)}</span>
                <span>{fmt.number(d.visitors)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p className="muted small">{t("visits.note")}</p>
    </div>
  );
}

/** Website visitor statistics for admins: today, the last 10 days and the last 30 days. */
export function VisitorsCard() {
  const { t } = useTranslation("dashboard");
  const report = useVisitorReport();
  return (
    <Card title={t("visits.title")}>
      <QueryState query={report}>{(r) => <VisitorStats report={r} />}</QueryState>
    </Card>
  );
}
