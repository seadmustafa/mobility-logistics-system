import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  type ErrorComponentProps,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { type ReactNode } from "react";

import appCss from "../styles.css?url";
import { ThemeProvider } from "../lib/theme";
import { usePageViews } from "../lib/page-views";
import { I18nProvider } from "../lib/i18n";
import { Header } from "../components/beko/header";
import { Footer } from "../components/beko/footer";
import { WhatsAppButton, CookieBanner } from "../components/beko/widgets";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-gradient">404</h1>
        <h2 className="mt-4 text-xl font-semibold">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center px-4 py-2 rounded-xl bg-[var(--cyan)] text-[oklch(0.14_0.03_260)] font-semibold"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold">This page didn't load</h1>
        <p className="mt-2 text-sm text-muted-foreground">Something went wrong on our end.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="px-4 py-2 rounded-xl bg-[var(--cyan)] text-[oklch(0.14_0.03_260)] font-semibold"
          >
            Try again
          </button>
          <a href="/" className="px-4 py-2 rounded-xl border border-border">
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Beko Travel — Autobus Shqipëri ↔ Itali" },
      {
        name: "description",
        content:
          "Linja të rregullta autobusi mes Shqipërisë, Italisë dhe Francës. Rezervo online me Beko Travel.",
      },
      { name: "author", content: "Beko Travel" },
      { property: "og:title", content: "Beko Travel — Autobus Shqipëri ↔ Itali" },
      {
        property: "og:description",
        content:
          "Linja të rregullta autobusi mes Shqipërisë, Italisë dhe Francës. Rezervo online me Beko Travel.",
      },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "Beko Travel" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Beko Travel — Autobus Shqipëri ↔ Itali" },
      {
        name: "twitter:description",
        content:
          "Linja të rregullta autobusi mes Shqipërisë, Italisë dhe Francës. Rezervo online me Beko Travel.",
      },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/logo.jpg", type: "image/jpeg" },
      { rel: "apple-touch-icon", href: "/logo.jpg" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      // Destination postcards on the homepage.
      { rel: "preconnect", href: "https://upload.wikimedia.org" },
      { rel: "preconnect", href: "https://images.unsplash.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=Inter:wght@400;500;600;700&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="sq" className="dark">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  usePageViews(pathname);

  // The staff panel brings its own layout, providers and styles: no website header, footer or widgets.
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return <Outlet />;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <I18nProvider>
          <div className="min-h-screen flex flex-col">
            <Header />
            <main className="flex-1">
              <Outlet />
            </main>
            <Footer />
            <WhatsAppButton />
            <CookieBanner />
          </div>
        </I18nProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
