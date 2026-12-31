import express, { type Request, type Response } from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { createApiApp } from "./api/app.js";

const __filename = fileURLToPath(import.meta.url);

async function createServer() {
  const app = createApiApp();

  const distPath = path.resolve(process.cwd(), "dist");
  const isCompiledServer = path.basename(__filename) === "server.js";
  const isProd =
    process.env.NODE_ENV === "production" ||
    (isCompiledServer && fs.existsSync(path.join(distPath, "index.html")));

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, "0.0.0.0", () => {
    console.log(`Mirsal server running at http://localhost:${port}`);
  });
}

createServer().catch((err) => {
  console.error("Server failed to start:", err);
  process.exit(1);
});
