import { Link } from "@tanstack/react-router";
import { Instagram, Mail, Phone, MapPin } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { BEKO } from "@/lib/beko";

export function Footer() {
  const { t } = useI18n();
  return (
    <footer className="relative border-t border-border bg-card/30 mt-20">
      <div className="absolute inset-0 mesh-bg opacity-20 pointer-events-none" />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 grid gap-10 md:grid-cols-4">
        <div className="md:col-span-1">
          <div className="flex items-center gap-3 mb-3">
            <img
              src="/logo.jpg"
              alt="Beko Travel"
              className="h-12 w-12 rounded-xl object-cover ring-1 ring-white/15"
            />
            <span className="font-display font-bold text-lg">
              Beko<span className="text-gradient">Travel</span>
            </span>
          </div>
          <p className="text-sm text-muted-foreground">{t("footer.tagline")}</p>
        </div>
        <div>
          <h4 className="text-sm font-semibold mb-3">{t("footer.quick")}</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>
              <Link to="/routes" className="hover:text-foreground">
                {t("nav.routes")}
              </Link>
            </li>
            <li>
              <Link to="/schedule" className="hover:text-foreground">
                {t("nav.schedule")}
              </Link>
            </li>
            <li>
              <Link to="/prices" className="hover:text-foreground">
                {t("nav.prices")}
              </Link>
            </li>
            <li>
              <Link to="/book" className="hover:text-foreground">
                {t("nav.book")}
              </Link>
            </li>
            <li>
              <Link to="/status" className="hover:text-foreground">
                {t("nav.status")}
              </Link>
            </li>
            <li>
              <Link to="/about" className="hover:text-foreground">
                {t("nav.about")}
              </Link>
            </li>
            <li>
              {/* Full page load: the staff panel is a separate, client-only bundle. */}
              <a href="/admin" className="hover:text-foreground" rel="nofollow">
                {t("staff.login")}
              </a>
            </li>
          </ul>
        </div>
        <div>
          <h4 className="text-sm font-semibold mb-3">{t("footer.contact")}</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li className="flex items-start gap-2">
              <MapPin className="h-4 w-4 mt-0.5 shrink-0 text-[var(--cyan)]" />
              <a
                href="https://maps.google.com/maps?q=42.0713887,19.5069864"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-foreground"
              >
                {BEKO.address}
              </a>
            </li>
            <li className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-[var(--cyan)]" />
              <a href={`tel:${BEKO.phone}`} className="hover:text-foreground">
                {BEKO.phone}
              </a>
            </li>
            <li className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-[var(--cyan)]" />
              <a href={`mailto:${BEKO.email}`} className="hover:text-foreground break-all">
                {BEKO.email}
              </a>
            </li>
            <li className="flex items-center gap-2">
              <Instagram className="h-4 w-4 text-[var(--cyan)]" />
              <a
                href={BEKO.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-foreground"
              >
                @{BEKO.instagram}
              </a>
            </li>
          </ul>
        </div>
        <div>
          <h4 className="text-sm font-semibold mb-3">{t("footer.legal")}</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>
              <Link to="/privacy" className="hover:text-foreground">
                {t("legal.privacy")}
              </Link>
            </li>
            <li>
              <Link to="/terms" className="hover:text-foreground">
                {t("legal.terms")}
              </Link>
            </li>
            <li>
              <Link to="/cancellation" className="hover:text-foreground">
                {t("legal.cancellation")}
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="relative border-t border-border px-4 sm:px-6 lg:px-8 py-4 text-xs text-muted-foreground text-center">
        © {new Date().getFullYear()} {BEKO.name}. {t("footer.rights")}
      </div>
    </footer>
  );
}
