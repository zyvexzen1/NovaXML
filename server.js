import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const MLBB_API_BASE = (process.env.MLBB_API_BASE || "https://mlbb-stats.rone.dev").replace(/\/$/, "");
const API_KEY = process.env.MLBB_API_KEY || "";

app.disable("x-powered-by");
app.use(express.json({ limit: "32kb" }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, app: "NovaXML", apiConfigured: Boolean(API_KEY), upstream: MLBB_API_BASE });
});

// Proxy GET publik saja. Jangan pernah meneruskan password, OTP, atau cookie akun.
app.get("/api/mlbb/*", async (req, res) => {
  try {
    const endpoint = req.params[0] || "";
    const lower = endpoint.toLowerCase();
    if (!endpoint || endpoint.includes("..") || lower.includes("auth") || lower.includes("login")) {
      return res.status(400).json({ error: "Endpoint tidak diizinkan." });
    }
    const target = new URL(`/api/${endpoint}`, MLBB_API_BASE);
    for (const [key, value] of Object.entries(req.query)) {
      if (typeof value === "string") target.searchParams.set(key, value);
    }
    const headers = { accept: "application/json" };
    if (API_KEY) headers["x-api-key"] = API_KEY;
    const upstream = await fetch(target, { method: "GET", headers, signal: AbortSignal.timeout(12000) });
    const body = await upstream.text();
    res.status(upstream.status).type(upstream.headers.get("content-type") || "application/json").send(body);
  } catch {
    res.status(502).json({ error: "Gagal menghubungi API MLBB. Periksa URL penyedia dan koneksi server." });
  }
});

app.get("*", (_req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));
app.listen(PORT, () => console.log(`NovaXML running on port ${PORT}`));
