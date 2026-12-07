import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { Menu, X, Moon, Sun, Globe } from "lucide-react";
import { useTheme } from "@/lib/theme";
import { useI18n, LANGS, type Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function Header() {
  const { theme, toggle } = useTheme();
  const { lang, setLang, t } = useI18n();
  const [open, setOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);

  const links: { to: string; key: string }[] = [
    { to: "/", key: "nav.home" },
    { to: "/about", key: "nav.about" },
    { to: "/routes", key: "nav.routes" },
    { to: "/schedule", key: "nav.schedule" },
    { to: "/prices", key: "nav.prices" },
    { to: "/travel-info", key: "nav.travel" },
    { to: "/faq", key: "nav.faq" },
    { to: "/contact", key: "nav.contact" },
  ];

  return (
    <header className="sticky top-0 z-50 glass border-b border-[var(--glass-border)]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex h-16 items-center gap-4">
        <Link to="/" className="flex items-center gap-2 shrink-0">
          <img
            src="/logo.jpg"
            alt="Beko Travel"
            className="h-12 w-12 rounded-xl object-cover ring-1 ring-white/15"
          />
          <span className="font-display font-bold text-lg tracking-tight">
            Beko<span className="text-gradient">Travel</span>
          </span>
        </Link>

        <nav className="hidden lg:flex items-center gap-1 ml-4">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="px-3 py-2 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-accent transition"
              activeProps={{ className: "px-3 py-2 rounded-lg text-sm text-foreground bg-accent" }}
              activeOptions={{ exact: l.to === "/" }}
            >
              {t(l.key)}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <div className="relative">
            <button
              onClick={() => setLangOpen((o) => !o)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-sm hover:bg-accent transition"
              aria-label="Language"
            >
              <Globe className="h-4 w-4" />
              <span className="font-medium">{LANGS.find((l) => l.code === lang)?.label}</span>
            </button>
            {langOpen && (
              <div className="absolute right-0 top-full mt-2 glass rounded-xl py-1 min-w-[120px] shadow-xl">
                {LANGS.map((l) => (
                  <button
                    key={l.code}
                    onClick={() => {
                      setLang(l.code as Lang);
                      setLangOpen(false);
                    }}
                    className={cn(
                      "w-full text-left px-3 py-1.5 text-sm hover:bg-accent flex items-center gap-2",
                      lang === l.code && "text-[var(--cyan)]",
                    )}
                  >
                    <span>{l.flag}</span>
                    <span>{l.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            onClick={toggle}
            aria-label="Toggle theme"
            className="p-2 rounded-lg hover:bg-accent transition"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <Link
            to="/book"
            className="hidden sm:inline-flex items-center px-4 py-2 rounded-xl text-sm font-semibold bg-[var(--amber)] text-[oklch(0.18_0.03_30)] hover:[box-shadow:var(--glow-amber)] transition"
          >
            {t("cta.bookNow")}
          </Link>

          <button
            onClick={() => setOpen((o) => !o)}
            className="lg:hidden p-2 rounded-lg hover:bg-accent"
            aria-label="Menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="lg:hidden border-t border-[var(--glass-border)] glass">
          <nav className="px-4 py-3 flex flex-col gap-1">
            {links.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                onClick={() => setOpen(false)}
                className="px-3 py-2 rounded-lg text-sm hover:bg-accent"
                activeProps={{
                  className: "px-3 py-2 rounded-lg text-sm bg-accent text-foreground",
                }}
                activeOptions={{ exact: l.to === "/" }}
              >
                {t(l.key)}
              </Link>
            ))}
            <Link
              to="/book"
              onClick={() => setOpen(false)}
              className="mt-2 px-3 py-2 rounded-lg text-sm font-semibold bg-[var(--amber)] text-[oklch(0.18_0.03_30)] text-center"
            >
              {t("cta.bookNow")}
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
