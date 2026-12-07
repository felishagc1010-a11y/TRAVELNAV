import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import path from "node:path";
import { fileURLToPath } from "node:url";
import apiRouter from "./routes/api.js";
import { pool, testConnection } from "./config/db.js";

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error("JWT_SECRET must be set to a random string of at least 32 characters. Copy .env.example to .env and configure it.");
  process.exit(1);
}

const app = express();
const port = Number(process.env.PORT || 5000);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const allowedOrigins = new Set([
  ...(process.env.CLIENT_ORIGIN || "http://localhost:5173").split(",").map((origin) => origin.trim()),
  "http://localhost:5173",
  "http://127.0.0.1:5173"
]);

app.disable("x-powered-by");
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors({ origin: (origin, callback) => callback(null, !origin || allowedOrigins.has(origin)), credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use("/uploads", express.static(path.join(__dirname, "uploads"), { maxAge: "1d" }));
app.get("/api/health", (_req, res) => res.json({ status: "ok", service: "TRAVELNAV API" }));
app.use("/api", apiRouter);
app.use((req, res) => res.status(404).json({ message: `No API route for ${req.method} ${req.path}` }));
app.use((error, _req, res, _next) => {
  console.error("Request failed:", error.message);
  if (error.code === "ER_NO_SUCH_TABLE" || error.code === "ER_BAD_DB_ERROR") {
    return res.status(503).json({ message: "TRAVELNAV database is not initialized. Run npm run db:init from the backend directory." });
  }
  if (error.code === "ER_DUP_ENTRY") return res.status(409).json({ message: "A record with those details already exists." });
  return res.status(500).json({ message: "The request could not be completed. Check the backend logs for details." });
});

async function start() {
  await testConnection();
  const server = app.listen(port, () => console.log(`TRAVELNAV API listening on http://localhost:${port}`));
  const shutdown = () => server.close(async () => { await pool.end(); process.exit(0); });
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

start().catch(async (error) => {
  console.error(`TRAVELNAV could not start: ${error.message}`);
  console.error("Start MySQL, configure backend/.env, and run npm run db:init before starting the API.");
  await pool.end().catch(() => {});
  process.exit(1);
});
