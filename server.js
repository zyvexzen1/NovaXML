import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const configuredBase = process.env.MLBB_API_BASE || "";
const API_BASES = configuredBase
  ? [configuredBase.replace(/\/$/, "")]
  : ["https://arena.rone.dev/api", "https://arena.fastapicloud.dev/api"];

const cache = new Map();
const CACHE_MS = 120_000;
const ALLOWED = [
  /^heroes$/,
  /^heroes\/rank$/,
  /^heroes\/positions$/,
  /^heroes\/[a-z0-9%._ -]+$/i,
  /^heroes\/[a-z0-9%._ -]+\/(stats|trends|skill-combos|counters|compatibility|relations)$/i,
  /^academy\/(roles|equipment|spells|emblems|ranks)$/,
  /^academy\/heroes\/[a-z0-9%._ -]+\/(builds|recommended|counters)$/i
];

app.disable("x-powered-by");
app.use(express.json({ limit: "32kb" }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, app: "NovaXML", apiConfigured: true, provider: "Rone Arena API", cacheSeconds: CACHE_MS / 1000 });
});

app.get("/api/mlbb/*", async (req, res) => {
  const endpoint = (req.params[0] || "").replace(/^\/+|\/+$/g, "");
  if (!ALLOWED.some((pattern) => pattern.test(endpoint))) {
    return res.status(404).json({ error: "Endpoint publik tidak tersedia." });
  }

  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(req.query)) {
    if (typeof value === "string" && value.length < 120) query.set(key, value);
  }
  const suffix = query.toString();
  const cacheKey = endpoint + (suffix ? "?" + suffix : "");
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.time < CACHE_MS) {
    res.set("X-NovaXML-Cache", "HIT");
    return res.status(cached.status).json(cached.body);
  }

  let lastError = "Upstream API tidak merespons.";
  for (const base of API_BASES) {
    try {
      const url = base.replace(/\/$/, "") + "/" + endpoint + (suffix ? "?" + suffix : "");
      const upstream = await fetch(url, {
        headers: { accept: "application/json", "user-agent": "NovaXML/1.0 (community analytics dashboard)" },
        signal: AbortSignal.timeout(12000)
      });
      const text = await upstream.text();
      let body;
      try { body = JSON.parse(text); } catch { body = { error: "Respons API bukan JSON." }; }
      if (!upstream.ok) {
        lastError = body?.detail || body?.message || `API mengembalikan HTTP ${upstream.status}.`;
        if (upstream.status >= 500 || upstream.status === 429) continue;
        return res.status(upstream.status).json({ error: lastError });
      }
      cache.set(cacheKey, { time: Date.now(), status: upstream.status, body });
      res.set("X-NovaXML-Cache", "MISS");
      return res.status(upstream.status).json(body);
    } catch (error) {
      lastError = error?.name === "TimeoutError" ? "Waktu tunggu API habis." : "Tidak dapat terhubung ke penyedia API.";
    }
  }
  res.status(502).json({ error: lastError, provider: "Rone Arena API" });
});

app.get("*", (_req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));
app.listen(PORT, () => console.log(`NovaXML running on port ${PORT}`));
