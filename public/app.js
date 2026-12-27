const $ = (s) => document.querySelector(s);
const pages = [...document.querySelectorAll(".page")];
const nav = [...document.querySelectorAll("nav button")];
const titles = { overview:"Overview", heroes:"Hero Database", meta:"Patch Center", combos:"Combo Meta", account:"Collection Analysis", player:"Player Lookup" };
let heroes = [];
let patchRecords = [];
let currentPatch = null;

function page(id) {
  pages.forEach((p) => p.classList.toggle("show", p.id === id));
  nav.forEach((b) => b.classList.toggle("active", b.dataset.page === id));
  $("#heading").textContent = titles[id] || "Overview";
}
nav.forEach((b) => b.addEventListener("click", () => page(b.dataset.page)));
document.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => page(b.dataset.go)));

function safe(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" })[c]);
}
function rows(payload) { return Array.isArray(payload?.records) ? payload.records : Array.isArray(payload) ? payload : []; }
function unwrap(body) {
  if (!body || body.code !== 0) throw new Error(body?.message || body?.detail || body?.error || "Data tidak tersedia.");
  return body.data ?? body;
}
async function api(path) {
  const response = await fetch("/api/mlbb/" + path, { headers: { accept:"application/json" }, cache:"no-store" });
  let body;
  try { body = await response.json(); } catch { throw new Error("Respons server tidak valid."); }
  if (!response.ok) throw new Error(body.error || body.detail || ("Request gagal: HTTP " + response.status));
  return unwrap(body);
}
function heroName(x) {
  return x?.data?.hero?.data?.name || x?.data?.main_hero?.data?.name || x?.data?.name || x?.name || "Unknown";
}
function heroImage(x) {
  return x?.data?.hero?.data?.head || x?.data?.hero?.data?.smallmap || x?.data?.head || x?.data?.main_hero?.data?.head || "";
}
function pct(value) {
  const n = Number(value);
  return Number.isFinite(n) ? (n <= 1 ? n * 100 : n).toFixed(2) + "%" : "—";
}
function showError(node, error) {
  node.innerHTML = '<div class="error">' + safe(error.message || error) + '<br><small>Periksa koneksi atau coba lagi nanti.</small></div>';
}
async function health() {
  try {
    const r = await fetch("/api/health");
    if (!r.ok) throw new Error();
    $("#serverState").textContent = "BACKEND ONLINE";
    $("#apiMetric").textContent = "Backend OK";
    $("#apiSub").textContent = "Status provider diperiksa terpisah";
  } catch {
    $("#serverState").textContent = "BACKEND OFFLINE";
    $("#apiMetric").textContent = "Offline";
    $("#apiSub").textContent = "Server tidak merespons";
  }
  try {
    const r = await fetch("/api/health/upstream");
    const data = await r.json();
    $("#apiSub").textContent = data.ok ? "Rone Arena API tersambung" : "Provider belum tersedia";
    $("#serverState").textContent = data.ok ? "API CONNECTED" : "API UNAVAILABLE";
  } catch {
    $("#apiSub").textContent = "Status provider tidak dapat diperiksa";
  }
}
async function loadRanks(target) {
  const node = $(target);
  node.innerHTML = '<div class="loading">Mengambil statistik…</div>';
  try {
    const rank = $("#rankFilter").value;
    const days = $("#daysFilter").value;
    const data = await api("heroes/rank?days=" + days + "&rank=" + encodeURIComponent(rank) + "&sort_field=win_rate&sort_order=desc&size=10&index=1&lang=en");
    const list = rows(data);
    if (!list.length) throw new Error("Belum ada statistik untuk filter ini.");
    node.innerHTML = list.map((x, i) => {
      const d = x.data || {};
      const name = heroName(x);
      const image = heroImage(x);
      return '<div class="rankrow"><span class="ranknum">' + (i + 1) + '</span>' +
        (image ? '<img src="' + safe(image) + '" alt="" loading="lazy">' : '<span class="avatarblank">✦</span>') +
        '<div class="rankname"><b>' + safe(name) + '</b><small>Pick ' + pct(d.main_hero_appearance_rate) + ' • Ban ' + pct(d.main_hero_ban_rate) + '</small></div><strong>' + pct(d.main_hero_win_rate) + '</strong></div>';
    }).join("");
  } catch (e) { showError(node, e); }
}
async function loadHeroes() {
  const grid = $("#heroGrid");
  grid.innerHTML = '<div class="loading">Memuat katalog hero…</div>';
  try {
    const data = await api("heroes/positions?size=150&index=1&order=asc&lang=en");
    heroes = rows(data);
    $("#heroTotal").textContent = data.total ?? heroes.length;
    $("#heroStatus").textContent = heroes.length + " HERO";
    renderHeroes();
  } catch (e) {
    $("#heroStatus").textContent = "API OFFLINE";
    showError(grid, e);
  }
}
function renderHeroes() {
  const term = $("#heroSearch").value.trim().toLowerCase();
  const role = $("#roleFilter").value.toLowerCase();
  const list = heroes.filter((x) => {
    const d = x?.data?.hero?.data || {};
    const roles = (d.sortid || d.roadsort || []).map((r) => r?.data?.sort_title || r?.data?.road_sort_title || "").join(" ").toLowerCase();
    return heroName(x).toLowerCase().includes(term) && (!role || roles.includes(role));
  });
  $("#heroGrid").innerHTML = list.length ? list.map((x) => {
    const d = x?.data?.hero?.data || {};
    const name = heroName(x), image = heroImage(x);
    const id = x?.data?.hero_id ?? d.heroid ?? x?.id ?? "—";
    const roles = (d.sortid || d.roadsort || []).map((r) => r?.data?.sort_title || r?.data?.road_sort_title).filter(Boolean).join(" / ") || "Hero";
    return '<button class="herocard" data-hero="' + safe(name) + '">' +
      (image ? '<img src="' + safe(image) + '" alt="" loading="lazy">' : '<span class="heroempty">✦</span>') +
      '<span><b>' + safe(name) + '</b><small>' + safe(roles) + '</small><small>ID ' + safe(id) + '</small></span></button>';
  }).join("") : '<div class="empty">Hero tidak ditemukan.</div>';
  document.querySelectorAll("[data-hero]").forEach((b) => b.addEventListener("click", () => heroDetail(b.dataset.hero)));
}
async function heroDetail(name) {
  const back = document.createElement("div");
  back.className = "modalback";
  back.innerHTML = '<div class="modal"><button class="modalclose" aria-label="Tutup">×</button><div class="loading">Memuat detail hero…</div></div>';
  document.body.append(back);
  back.addEventListener("click", (e) => { if (e.target === back || e.target.closest(".modalclose")) back.remove(); });
  try {
    const data = await api("heroes/" + encodeURIComponent(name) + "?size=1&index=1&lang=en");
    const item = rows(data)[0];
    if (!item) throw new Error("Detail hero tidak ditemukan.");
    const outer = item.data || {};
    const d = outer.hero?.data || outer;
    const skills = (d.heroskilllist || []).flatMap((x) => x.skilllist || []);
    const skillHtml = skills.length ? skills.map((s) => '<div class="skill"><b>' + safe(s.skillname || "Skill") + '</b><p>' + safe(String(s.skilldesc || "").replace(/<[^>]*>/g, " ").slice(0, 500)) + '</p></div>').join("") : '<p>Deskripsi skill tidak disediakan endpoint ini.</p>';
    const image = d.head_big || outer.head_big || d.head || outer.head || "";
    back.querySelector(".modal").innerHTML = '<button class="modalclose" aria-label="Tutup">×</button>' +
      '<div class="detailhead">' + (image ? '<img src="' + safe(image) + '" alt="">' : '') +
      '<div><small class="eyebrow">HERO PROFILE</small><h2>' + safe(d.name || name) + '</h2><p>' + safe((d.speciality || []).join(" • ")) + '</p></div></div>' +
      '<p>' + safe((d.story || "").slice(0, 900)) + '</p><h3>Skill</h3>' + skillHtml +
      '<small class="source">Sumber: Rone Arena API. Data dapat berubah.</small>';
  } catch (e) { showError(back.querySelector(".modal"), e); }
}
async function loadPatches() {
  const node = $("#metaList");
  node.innerHTML = '<div class="loading">Memuat patch notes…</div>';
  try {
    const data = await api("patches");
    patchRecords = rows(data);
    if (!patchRecords.length) throw new Error("Belum ada patch notes yang tersedia.");
    node.innerHTML = patchRecords.slice(0, 12).map((p) =>
      '<button class="patchcard" data-version="' + safe(p.version) + '"><span class="tag">' + safe(p.version) + '</span><b>' + safe(p.title || ("Patch " + p.version)) + '</b><small>' + (p.date ? new Date(p.date).toLocaleDateString("id-ID") : "Tanggal tidak tersedia") + '</small></button>'
    ).join("");
    node.querySelectorAll("[data-version]").forEach((b) => b.addEventListener("click", () => patchDetail(b.dataset.version)));
    $("#patchStatus").textContent = "PATCH DATA LIVE";
  } catch (e) {
    $("#patchStatus").textContent = "API OFFLINE";
    showError(node, e);
  }
}
async function patchDetail(version) {
  const node = $("#patchDetail");
  node.innerHTML = '<div class="loading">Memuat rincian patch ' + safe(version) + '…</div>';
  try {
    const data = await api("patches/" + encodeURIComponent(version));
    currentPatch = data;
    const changes = Array.isArray(data.heroes) ? data.heroes : [];
    const counts = { buff:0, nerf:0, adjust:0, other:0 };
    changes.forEach((x) => counts[x.change] = (counts[x.change] || 0) + 1);
    node.innerHTML = '<div class="metaStats"><div><b>' + counts.buff + '</b><span>BUFF</span></div><div><b>' + counts.nerf + '</b><span>NERF</span></div><div><b>' + counts.adjust + '</b><span>ADJUST</span></div></div>' +
      '<h3>' + safe(data.title || ("Patch " + version)) + '</h3>' +
      (changes.length ? changes.map((x) => '<div class="metaline"><span class="metaicon">' + (x.change === "buff" ? "↑" : x.change === "nerf" ? "↓" : "↔") + '</span><b>' + safe(x.name) + '</b><small>' + safe(x.change || "change") + '</small></div>').join("") : '<p>Catatan ini tidak memuat daftar perubahan hero terstruktur.</p>') +
      '<p class="source">Data patch dari catatan game yang disediakan Rone Arena API.</p>';
  } catch (e) { showError(node, e); }
}
function analyzeCollection() {
  const h = Math.max(0, Number($("#heroCount").value) || 0);
  const s = Math.max(0, Number($("#skinCount").value) || 0);
  const e = Math.max(0, Number($("#emblemCount").value) || 0);
  $("#accountResult").textContent = "Koleksi: " + h + " hero • " + s + " skin • " + e + " emblem max. Ini hanya ringkasan angka yang kamu masukkan, bukan penilaian akun.";
}
$("#heroSearch").addEventListener("input", renderHeroes);
$("#roleFilter").addEventListener("change", renderHeroes);
$("#rankFilter").addEventListener("change", () => { loadRanks("#topRanks"); loadRanks("#metaLiveRanks"); });
$("#daysFilter").addEventListener("change", () => { loadRanks("#topRanks"); loadRanks("#metaLiveRanks"); });
$("#refreshRank").addEventListener("click", () => { loadRanks("#topRanks"); loadRanks("#metaLiveRanks"); });
$("#analyze").addEventListener("click", analyzeCollection);
health();
loadHeroes();
loadRanks("#topRanks");
loadRanks("#metaLiveRanks");
loadPatches();
