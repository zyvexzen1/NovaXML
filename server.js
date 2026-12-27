import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
const root = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const customBase = process.env.MLBB_API_BASE?.trim().replace(/\/$/, "");
const BASES = customBase ? [customBase] : ["https://arena.fastapicloud.dev/api", "https://arena.rone.dev/api"];
const CACHE = new Map();
const CACHE_MS = 120000;
const ALLOWED = [
  /^heroes$/,
  /^heroes\/rank$/,
  /^heroes\/positions$/,
  /^heroes\/[a-z0-9%._ -]+$/i,
  /^heroes\/[a-z0-9%._ -]+\/(stats|trends|skill-combos|counters|compatibility|relations|patches)$/i,
  /^patches$/,
  /^patches\/[0-9.]+$/,
  /^news$/
];

app.disable("x-powered-by");
app.use(express.static(path.join(root, "public"), { extensions: ["html"] }));

async function requestProvider(endpoint, query) {
  let lastError = "Penyedia API tidak merespons.";
  for (const base of BASES) {
    try {
      const url = base + "/" + endpoint + (query ? "?" + query : "");
      const response = await fetch(url, {
        headers: { accept: "application/json", "user-agent": "NovaXML/2.0 community dashboard" },
        signal: AbortSignal.timeout(12000)
      });
      const raw = await response.text();
      let body;
      try { body = JSON.parse(raw); } catch { body = { error: "Respons penyedia bukan JSON." }; }
      if (!response.ok) {
        lastError = body.detail || body.message || ("HTTP " + response.status);
        if (response.status >= 500 || response.status === 429) continue;
        return { status: response.status, body };
      }
      return { status: response.status, body };
    } catch (error) {
      lastError = error.name === "TimeoutError" ? "Waktu tunggu penyedia habis." : "Tidak dapat terhubung ke penyedia API.";
    }
  }
  return { status: 502, body: { error: lastError, provider: "Rone Arena API" } };
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, app: "NovaXML", backend: "online", provider: "Rone Arena API", cacheSeconds: CACHE_MS / 1000 });
});

app.get("/api/health/upstream", async (_req, res) => {
  const result = await requestProvider("heroes", "size=1&index=1&lang=en");
  res.status(result.status).json({
    ok: result.status === 200 && result.body?.code === 0,
    provider: "Rone Arena API",
    status: result.status,
    message: result.body?.message || result.body?.error || (result.status === 200 ? "Provider merespons." : "Provider belum tersedia.")
  });
});

app.get("/api/mlbb/*", async (req, res) => {
  const endpoint = (req.params[0] || "").replace(/^\/+|\/+$/g, "");
  if (!ALLOWED.some((rule) => rule.test(endpoint))) return res.status(404).json({ error: "Endpoint publik tidak diizinkan." });

  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(req.query)) {
    if (typeof value === "string" && value.length <= 100) query.set(key, value);
    else if (Array.isArray(value)) value.slice(0, 6).forEach((entry) => {
      if (typeof entry === "string" && entry.length <= 50) query.append(key, entry);
    });
  }
  const suffix = query.toString();
  const key = endpoint + (suffix ? "?" + suffix : "");
  const cached = CACHE.get(key);
  if (cached && Date.now() - cached.time < CACHE_MS) {
    res.set("X-NovaXML-Cache", "HIT");
    return res.status(cached.status).json(cached.body);
  }
  const result = await requestProvider(endpoint, suffix);
  if (result.status === 200 && result.body?.code === 0) CACHE.set(key, { time: Date.now(), status: result.status, body: result.body });
  res.set("X-NovaXML-Cache", "MISS");
  res.status(result.status).json(result.body);
});

app.get("*", (_req, res) => res.sendFile(path.join(root, "public", "index.html")));
app.listen(PORT, () => console.log("NovaXML listening on port " + PORT));
