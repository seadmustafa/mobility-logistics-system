import { defineConfig, loadEnv, type Plugin } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsConfigPaths from "vite-tsconfig-paths";
import { nitro } from "nitro/vite";
import { request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";

/**
 * Dev only: forwards /api/* to the backend. Vite's server.proxy cannot be used because the Start/Nitro dev
 * handler answers every path itself; this middleware is registered before it.
 */
function devApiProxy(backend: string): Plugin {
  const target = new URL(backend);
  const send = target.protocol === "https:" ? httpsRequest : httpRequest;
  return {
    name: "beko:dev-api-proxy",
    apply: "serve",
    enforce: "pre",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url?.startsWith("/api/")) return next();
        const upstream = send(
          {
            protocol: target.protocol,
            hostname: target.hostname,
            port: target.port,
            method: req.method,
            path: req.url,
            headers: { ...req.headers, host: target.host },
          },
          (upRes) => {
            res.writeHead(upRes.statusCode ?? 502, upRes.headers);
            upRes.pipe(res);
          },
        );
        upstream.on("error", () => {
          if (!res.headersSent) res.writeHead(502, { "content-type": "application/json" });
          res.end(
            JSON.stringify({
              success: false,
              data: null,
              error: { code: "NETWORK_ERROR", message: `Backend not reachable at ${backend}` },
            }),
          );
        });
        req.pipe(upstream);
      });
    },
  };
}

// Beko Travel website + (from phase 3) staff admin, one TanStack Start app.
//
// Dev:   `npm run dev` on http://localhost:3000; /api is forwarded to the Spring Boot backend
//        (BACKEND_URL, default http://localhost:8080), so the browser only ever talks to one origin.
// Build: `npm run build` produces a Node server in .output/ (`npm start`). In production put it behind
//        the same reverse proxy as the backend: `/` -> this server, `/api` -> Spring Boot.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  // 127.0.0.1, not "localhost": on Windows Node may resolve localhost to IPv6 (::1) first.
  const backend = env.BACKEND_URL || "http://127.0.0.1:8080";

  return {
    server: { port: 3000, strictPort: true },
    resolve: {
      dedupe: ["react", "react-dom", "@tanstack/react-query", "@tanstack/query-core"],
    },
    plugins: [
      devApiProxy(backend),
      tailwindcss(),
      tsConfigPaths({ projects: ["./tsconfig.json"] }),
      tanstackStart({
        // src/server.ts wraps the SSR handler with a friendly error page.
        server: { entry: "server" },
        importProtection: { behavior: "error", client: { files: ["**/server/**"] } },
      }),
      nitro({ preset: "node-server" }),
      viteReact(),
    ],
  };
});
