import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

function localHistoryPlugin() {
  return {
    name: "antikor-local-history",

    apply: "serve",

    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (req.method !== "GET") {
          return next();
        }

        const pathname = (req.url ?? "").split("?")[0];

        const match = pathname.match(
          /^\/data\/history\/(index|\d{4}-\d{2}-\d{2})\.json$/,
        );

        if (!match) {
          return next();
        }

        try {
          const filename = `${match[1]}.json`;

          const filePath = resolve(
            server.config.root,
            "data",
            "history",
            filename,
          );

          const content = await readFile(filePath, "utf8");

          res.statusCode = 200;

          res.setHeader("Content-Type", "application/json; charset=utf-8");

          res.end(content);
        } catch (error) {
          res.statusCode = error.code === "ENOENT" ? 404 : 500;

          res.setHeader("Content-Type", "application/json; charset=utf-8");

          res.end(
            JSON.stringify({
              error: "Arşiv dosyası okunamadı.",
            }),
          );
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), localHistoryPlugin()],

  publicDir: "public",

  server: {
    port: 5173,
    host: true,
  },

  build: {
    outDir: "dist",
    emptyOutDir: true,
  },
});
