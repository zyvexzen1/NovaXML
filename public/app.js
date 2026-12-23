const $ = (selector) => document.querySelector(selector);
const pages = [...document.querySelectorAll(".page")];
const nav = [...document.querySelectorAll("nav button")];
const heading = $("#heading");
let allHeroes = [];
let currentMeta = "buff";

function showPage(id) {
  pages.forEach((page) => page.classList.toggle("show", page.id === id));
  nav.forEach((button) => button.classList.toggle("active", button.dataset.page === id));
  heading.textContent = ({ overview:"Overview", heroes:"Hero Database", meta:"S43 Meta Center", combos:"Combo Meta", account:"Account Analysis", player:"Player Lookup" })[id] || "Overview";
}
nav.forEach((button) => button.addEventListener("click", () => showPage(button.dataset.page)));
document.querySelectorAll("[data-go]").forEach((button) => button.addEventListener("click", () => showPage(button.dataset.go)));

async function api(path) {
  const response = await fetch("/api/mlbb/" + path, { headers: { accept: "application/json" } });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || body.detail || "API request gagal.");
  if (body.code && body.code !== 0) throw new Error(body.message || "API provider mengembalikan error.");
  return body?.data ?? body;
}
function records(payload) { return Array.isArray(payload?.records) ? payload.records : Array.isArray(payload) ? payload : []; }
function heroName(item) { return item?.data?.hero?.data?.name || item?.data?.main_hero?.data?.name || item?.name || "Unknown"; }
function heroImage(item) { return item?.data?.hero?.data?.head || item?.data?.hero?.data?.smallmap || item?.data?.main_hero?.data?.head || ""; }
function percent(value) { const n = Number(value); return Number.isFinite(n) ? (n <= 1 ? n * 100 : n).toFixed(2) + "%" : "—"; }
function escapeHtml(value) { return String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" })[c]); }

async function loadHealth() {
  try {
    const response = await fetch("/api/health");
    if (!response.ok) throw new Error();
    $("#serverState").textContent = "BACKEND ONLINE";
    $("#apiMetric").textContent = "Proxy Ready";
    $("#apiSub").textContent = "Live data diuji saat diminta";
  } catch {
    $("#serverState").textContent = "SERVER ERROR";
    $("#apiMetric").textContent = "Offline";
    $("#apiSub").textContent = "Backend tidak merespons";
  }
}

async function loadRanks(target = "#topRanks") {
  const node = $(target);
  node.innerHTML = '<div class="loading">Mengambil statistik…</div>';
  const rank = $("#rankFilter").value;
  const days = $("#daysFilter").value;
  try {
    const data = await api(`heroes/rank?days=${days}&rank=${encodeURIComponent(rank)}&sort_field=win_rate&sort_order=desc&size=10&index=1&lang=id`);
    const list = records(data);
    if (!list.length) throw new Error("Penyedia API belum mengembalikan statistik untuk filter ini.");
    node.innerHTML = list.map((item, index) => {
      const d = item?.data || {};
      const name = heroName(item);
      const win = percent(d.main_hero_win_rate);
      const pick = percent(d.main_hero_appearance_rate);
      const ban = percent(d.main_hero_ban_rate);
      const img = heroImage(item);
      return `<div class="rankrow"><span class="ranknum">${index + 1}</span>${img ? `<img src="${escapeHtml(img)}" alt="" loading="lazy">` : '<span class="avatarblank">✦</span>'}<div class="rankname"><b>${escapeHtml(name)}</b><small>Pick ${pick} • Ban ${ban}</small></div><strong>${win}</strong></div>`;
    }).join("");
  } catch (error) {
    node.innerHTML = `<div class="error">${escapeHtml(error.message)}<br><small>Coba refresh beberapa saat lagi.</small></div>`;
  }
}

async function loadHeroes() {
  $("#heroGrid").innerHTML = '<div class="loading">Memuat katalog hero…</div>';
  try {
    const data = await api("heroes/positions?size=100&index=1&order=asc&lang=id");
    allHeroes = records(data);
    $("#heroTotal").textContent = data.total ?? allHeroes.length;
    $("#heroStatus").textContent = `${data.total ?? allHeroes.length} HERO LOADED`;
    renderHeroes();
  } catch (error) {
    $("#heroStatus").textContent = "API ERROR";
    $("#heroGrid").innerHTML = `<div class="error">${escapeHtml(error.message)}</div>`;
  }
}
function renderHeroes() {
  const term = $("#heroSearch").value.trim().toLowerCase();
  const role = $("#roleFilter").value.toLowerCase();
  const filtered = allHeroes.filter((item) => {
    const name = heroName(item).toLowerCase();
    const roles = (item?.data?.hero?.data?.sortid || []).map((x) => x?.data?.sort_title?.toLowerCase()).join(" ");
    return name.includes(term) && (!role || roles.includes(role.toLowerCase()));
  });
  $("#heroGrid").innerHTML = filtered.length ? filtered.map((item) => {
    const name = heroName(item), img = heroImage(item);
    const id = item?.data?.hero_id ?? item?.data?.hero?.data?.heroid ?? "";
    const roles = (item?.data?.hero?.data?.sortid || []).map((x) => x?.data?.sort_title).filter(Boolean).join(" / ") || "Hero";
    return `<button class="herocard" data-hero="${escapeHtml(name)}">${img ? `<img src="${escapeHtml(img)}" alt="" loading="lazy">` : '<span class="heroempty">✦</span>'}<span><b>${escapeHtml(name)}</b><small>${escapeHtml(roles)}</small><small>ID ${escapeHtml(id)}</small></span></button>`;
  }).join("") : '<div class="empty">Hero tidak ditemukan.</div>';
  document.querySelectorAll("[data-hero]").forEach((button) => button.addEventListener("click", () => showHeroDetail(button.dataset.hero)));
}
async function showHeroDetail(name) {
  const panel = document.createElement("div");
  panel.className = "modalback";
  panel.innerHTML = '<div class="modal"><button class="modalclose" aria-label="Tutup">×</button><div class="loading">Memuat detail hero…</div></div>';
  document.body.append(panel);
  panel.addEventListener("click", (event) => { if (event.target === panel || event.target.closest(".modalclose")) panel.remove(); });
  try {
    const data = await api("heroes/" + encodeURIComponent(name) + "?size=1&index=1&lang=id");
    const item = records(data)[0];
    const d = item?.data?.hero?.data || item?.data || {};
    const skills = (d.heroskilllist || []).flatMap((x) => x.skilllist || []);
    const relation = item?.data?.relation || {};
    const skillHtml = skills.map((s) => `<div class="skill"><b>${escapeHtml(s.skillname || "Skill")}</b><p>${escapeHtml((s.skilldesc || "").replace(/<[^>]*>/g, " ").slice(0, 360))}</p></div>`).join("");
    panel.querySelector(".modal").innerHTML = `<button class="modalclose" aria-label="Tutup">×</button><div class="detailhead">${d.head_big || d.head ? `<img src="${escapeHtml(d.head_big || d.head)}" alt="">` : ""}<div><small class="eyebrow">HERO PROFILE</small><h2>${escapeHtml(d.name || name)}</h2><p>${escapeHtml((d.speciality || []).join(" • ") || "Mobile Legends hero")}</p></div></div><p>${escapeHtml((d.story || "").slice(0,700))}</p><h3>Skill</h3>${skillHtml || '<p>Detail skill tidak tersedia.</p>'}<h3>Relasi hero</h3><p>Strong: ${(relation.strong?.target_hero_id || []).join(", ") || "—"} · Weak: ${(relation.weak?.target_hero_id || []).join(", ") || "—"}</p><small class="source">Data from Rone Arena API.</small>`;
  } catch (error) {
    panel.querySelector(".modal").innerHTML = `<button class="modalclose" aria-label="Tutup">×</button><div class="error">${escapeHtml(error.message)}</div>`;
  }
}

const patch = {
  buff: ["Ruby","Argus","Uranus","Lukas","Aldous","X.Borg","Silvanna","Yu Zhong","Phoveus","Edith","Arlott","Sora","Alice","Zilong","Chou","Lapu-Lapu","Jawhead","Thamuz","Minsitthar","Guinevere","Esmeralda","Terizla","Benedetta","Lancelot","Melissa","Wanwan","Natan"],
  nerf: ["Masha","Barats","Paquito","Cici","Nolan","Obsidia","Kalea"],
  adjust: ["Freya","Dyrroth","Sun","Fredrinn","Angela","Khufra"]
};
function renderMeta(type) {
  currentMeta = type;
  document.querySelectorAll("[data-meta]").forEach((b) => b.classList.toggle("selected", b.dataset.meta === type));
  $("#metaList").innerHTML = patch[type].map((name) => `<div class="metaline"><span class="metaicon">${type === "buff" ? "↑" : type === "nerf" ? "↓" : "↔"}</span><b>${name}</b><small>${type === "buff" ? "Buff / scaling skill" : type === "nerf" ? "Nerf / penyesuaian kekuatan" : "Adjustment / perubahan mekanik"}</small></div>`).join("");
}
document.querySelectorAll("[data-meta]").forEach((button) => button.addEventListener("click", () => renderMeta(button.dataset.meta)));

$("#heroSearch").addEventListener("input", renderHeroes);
$("#roleFilter").addEventListener("change", renderHeroes);
$("#rankFilter").addEventListener("change", () => { loadRanks("#topRanks"); loadRanks("#metaLiveRanks"); });
$("#daysFilter").addEventListener("change", () => { loadRanks("#topRanks"); loadRanks("#metaLiveRanks"); });
$("#refreshRank").addEventListener("click", () => { loadRanks("#topRanks"); loadRanks("#metaLiveRanks"); });
$("#analyze").addEventListener("click", () => {
  const h = Math.max(0, Number($("#heroCount").value) || 0);
  const s = Math.max(0, Number($("#skinCount").value) || 0);
  const e = Math.max(0, Number($("#emblemCount").value) || 0);
  $("#accountResult").textContent = `Koleksi tercatat: ${h} hero, ${s} skin, ${e} emblem max. Ini ringkasan input, bukan penilaian harga akun.`;
});

renderMeta("buff");
loadHealth();
loadHeroes();
loadRanks("#topRanks");
loadRanks("#metaLiveRanks");
