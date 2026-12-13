import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import fs from "fs";

const SERVER_ENV_KEYS = ["ANTHROPIC_API_KEY", "ANTHROPIC_MODEL", "LLM_CACHE_DIR", "LLM_CACHE_DISABLED"];

/**
 * Dev-only: serve the Vercel functions in api/*.ts from the Vite dev server, so
 * `npm run dev` runs Live mode without the Vercel CLI. Routes without a matching
 * api/<name>.ts fall through to the proxy below (the legacy Python backend used by Demo mode).
 */
function devApi(): Plugin {
  return {
    name: "rifto-dev-api",
    apply: "serve",
    configureServer(server) {
      // Load server-only secrets from .env / .env.local into process.env (never exposed to the client).
      const env = loadEnv("development", process.cwd(), "");
      for (const key of SERVER_ENV_KEYS) if (env[key] && !process.env[key]) process.env[key] = env[key];

      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url ?? "/", "http://localhost");
        const match = url.pathname.match(/^\/api\/([a-z-]+)$/);
        if (!match) return next();
        const file = path.resolve(__dirname, "api", `${match[1]}.ts`);
        if (!fs.existsSync(file)) return next();

        try {
          const mod = await server.ssrLoadModule(file);
          const method = req.method ?? "GET";
          const handler = mod[method];
          if (typeof handler !== "function") {
            res.statusCode = 405;
            return res.end();
          }
          const chunks: Buffer[] = [];
          for await (const chunk of req) chunks.push(chunk as Buffer);
          const headers = new Headers();
          for (const [k, v] of Object.entries(req.headers)) {
            if (typeof v === "string") headers.set(k, v);
            else if (Array.isArray(v)) headers.set(k, v.join(", "));
          }
          const request = new Request(url.href, {
            method,
            headers,
            body: method === "GET" || method === "HEAD" ? undefined : Buffer.concat(chunks),
          });
          const response: Response = await handler(request);
          res.statusCode = response.status;
          response.headers.forEach((value, key) => res.setHeader(key, value));
          res.end(Buffer.from(await response.arrayBuffer()));
        } catch (err) {
          server.ssrFixStacktrace(err as Error);
          next(err);
        }
      });
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(() => ({
  server: {
    host: "::",
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:8000",
        changeOrigin: true,
        rewrite: (path) => path,
      },
    },
  },
  plugins: [devApi(), react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
