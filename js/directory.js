// AI tools directory: browse, filter and open every tool in data/technologies.json.
// A tool's page is the same file with #tool-<id> in the address, so links can be shared.
{
const $ = id => document.getElementById(id);
const esc = x => String(x ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const FILES = ["technologies", "categories", "stages", "roles", "sdlc", "projects", "architecture-patterns", "industries", "learning", "ai-types"];
const COLORS = ["#c23c00", "#0b6e4f", "#1d4ed8", "#9d174d", "#b45309", "#0f766e", "#be123c", "#4338ca", "#15803d", "#334155", "#7c2d12", "#0369a1"];
const KIND = { tool: "Tool", library: "Open-source library", service: "Cloud service", model: "Model", standard: "Standard or protocol", course: "Course", book: "Book", certification: "Certification" };
const PRICING = ["Free", "Open source", "Freemium", "Usage-based", "Paid"];

Promise.all(FILES.map(f => fetch(`data/${f}.json`).then(r => { if (!r.ok) throw new Error(`data/${f}.json (${r.status})`); return r.json(); })))
  .then(a => { const d = {}; FILES.forEach((f, i) => d[f] = a[i]); start(d); })
  .catch(e => { $("dsum").textContent = `Could not load the directory: ${e.message}. Try reloading.`; });

function start(d) {
  const ALL = d.technologies.items;
  const byName = new Map(); for (const t of ALL) { byName.set(t.name.toLowerCase(), t); for (const a of t.aliases || []) byName.set(a.toLowerCase(), t); }
  const catById = new Map(d.categories.map(c => [c.id, c]));
  const T = ALL.filter(t => t.directory);
  const dirs = [...new Set(T.map(t => t.directory))].sort((a, b) => a === "Learning" ? 1 : b === "Learning" ? -1 : a.localeCompare(b));
  const color = t => COLORS[dirs.indexOf(t.directory) % COLORS.length];
  const mono = (t, big) => `<span class="mono${big ? " big" : ""}" style="background:${color(t)}" aria-hidden="true">${esc(t.name.replace(/[^A-Za-z0-9]/g, "").slice(0, 1).toUpperCase())}</span>`;
  const kStars = n => n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1) + "k" : String(n);

  // where each tool is mentioned across the guide
  const where = new Map(), roleUse = new Map();
  const note = (n, w) => { const t = byName.get(String(n).toLowerCase()); if (!t) return; const l = where.get(t.id) || []; if (!l.some(x => x.section === w.section && x.title === w.title)) l.push(w); where.set(t.id, l); };
  const useBy = (n, role) => { const t = byName.get(String(n).toLowerCase()); if (!t) return; const s = roleUse.get(t.id) || new Set(); s.add(role); roleUse.set(t.id, s); };
  d.categories.forEach(c => c.items.forEach(n => note(n, { section: "Stack category", title: c.name, href: "index.html#scale" })));
  d.sdlc.steps.forEach(s => s.tools.forEach(n => note(n, { section: "AI-SDLC", title: s.name, href: "index.html#sh" })));
  d.roles.itRoles.forEach(r => r.uses.forEach(u => u.tools.forEach(n => { note(n, { section: "IT role", title: `${r.name}: ${u.task}`, href: "index.html#ro" }); useBy(n, r.name); })));
  d.roles.aiRoles.forEach(r => r.stack.forEach(n => { note(n, { section: "AI role", title: r.name, href: "index.html#nr" }); useBy(n, r.name); }));
  d.projects.forEach(p => p.stack.forEach(n => note(n, { section: "Project", title: p.name, href: "index.html#pj" })));
  d["architecture-patterns"].forEach(p => p.tools.forEach(n => note(n, { section: "Pattern", title: p.name, href: "index.html#pt" })));
  d.industries.forEach(p => p.tools.forEach(n => note(n, { section: "Industry", title: p.name, href: "index.html#in" })));
  d.learning.forEach(l => [...l.courses, ...l.books, ...l.certifications].forEach(n => note(n, { section: "Learning", title: l.track, href: "index.html#le" })));
  d["ai-types"].types.forEach(x => x.stack.forEach(s => s.tools.forEach(n => note(n, { section: "Type of AI", title: x.name, href: "index.html#ty" }))));
  const mentions = t => (where.get(t.id) || []).length;
  const pop = t => (t.stars || 0) + mentions(t) * 500;

  // ---------- filters ----------
  const roles = [...new Set([...d.roles.itRoles.map(r => r.name), ...d.roles.aiRoles.map(r => r.name)])].sort();
  $("dp").innerHTML = `<option value="">Any</option>` + PRICING.map(p => `<option>${p}</option>`).join("");
  $("dk").innerHTML = `<option value="">Any</option>` + Object.entries(KIND).filter(([k]) => T.some(t => t.kind === k)).map(([k, v]) => `<option value="${k}">${v}</option>`).join("");
  $("ds").innerHTML = `<option value="">Any</option>` + d.stages.map(s => `<option value="${s.id}">${s.id}. ${esc(s.name)}</option>`).join("");
  $("dr").innerHTML = `<option value="">Any</option>` + roles.map(r => `<option>${esc(r)}</option>`).join("");
  let cat = "";
  $("dread").innerHTML = [[T.filter(t => t.directory !== "Learning").length, "tools and services"], [T.filter(t => t.directory === "Learning").length, "courses, books and certifications"], [dirs.length, "categories"]].map(([b, s]) => `<div><b>${b}</b><span>${s}</span></div>`).join("");
  function drawCats(list) {
    $("dcats").innerHTML = [["", "All", list.length], ...dirs.map(c => [c, c, list.filter(t => t.directory === c).length])].map(([v, l, n]) => `<button type="button" data-c="${esc(v)}" aria-pressed="${cat === v}">${esc(l)}<small>${n}</small></button>`).join("");
  }
  function filtered(ignoreCat) {
    const q = $("dq").value.trim().toLowerCase(), p = $("dp").value, k = $("dk").value, s = +$("ds").value, r = $("dr").value;
    return T.filter(t => (ignoreCat || !cat || t.directory === cat) && (!p || t.pricing === p) && (!k || t.kind === k) && (!s || t.stages.includes(s)) && (!r || roleUse.get(t.id)?.has(r))
      && (!q || [t.name, t.description, t.directory, ...(t.aliases || []), ...t.categories.map(c => catById.get(c)?.name || "")].join(" ").toLowerCase().includes(q)));
  }
  function drawGrid() {
    drawCats(filtered(true));
    const rows = filtered(false); const s = $("dsort").value;
    rows.sort(s === "az" ? (a, b) => a.name.localeCompare(b.name) : s === "men" ? (a, b) => mentions(b) - mentions(a) || a.name.localeCompare(b.name) : (a, b) => pop(b) - pop(a) || a.name.localeCompare(b.name));
    $("dsum").textContent = `${rows.length} of ${T.length} ${cat ? `in ${cat}` : "entries"}`;
    $("dgrid").innerHTML = rows.length ? rows.map(card).join("") : `<div class="empty">Nothing matches. Try a shorter word or clear the filters.</div>`;
  }
  const card = t => `<a class="tcard" href="#tool-${esc(t.id)}"><div class="thead">${mono(t)}<div><h3>${esc(t.name)}</h3><small>${esc(t.directory)}</small></div></div><p class="tdesc">${esc(t.description)}</p><div class="tmeta"><span class="badge${/Free|Open source/.test(t.pricing) ? " free" : ""}">${esc(t.pricing)}</span><span class="badge">${esc(KIND[t.kind] || t.kind)}</span>${t.stars ? `<span class="stars">★ ${kStars(t.stars)}</span>` : ""}</div></a>`;
  $("dcats").addEventListener("click", e => { const b = e.target.closest("[data-c]"); if (!b) return; cat = b.dataset.c; drawGrid(); });
  for (const id of ["dp", "dk", "ds", "dr", "dsort"]) $(id).addEventListener("change", drawGrid);
  $("dq").addEventListener("input", drawGrid);
  $("dreset").addEventListener("click", () => { cat = ""; for (const id of ["dq", "dp", "dk", "ds", "dr"]) $(id).value = ""; drawGrid(); });

  // ---------- tool page ----------
  function detail(id) {
    const t = ALL.find(x => x.id === id);
    if (!t) { $("detail").innerHTML = `<p class="empty">That tool isn't in the directory. <a href="#top">Back to all tools</a></p>`; return; }
    const cats = t.categories.map(c => catById.get(c)).filter(Boolean);
    const alts = T.filter(x => x !== t && (x.directory === t.directory || x.categories.some(c => t.categories.includes(c)))).sort((a, b) => (b.categories.some(c => t.categories.includes(c)) - a.categories.some(c => t.categories.includes(c))) || pop(b) - pop(a)).slice(0, 6);
    const ws = where.get(t.id) || [], rs = [...(roleUse.get(t.id) || [])];
    const fact = (k, v) => v ? `<dt>${esc(k)}</dt><dd>${v}</dd>` : "";
    $("detail").innerHTML = `
      <div class="dhero">${t.directory ? mono(t, true) : ""}<div><h1>${esc(t.name)}</h1><p class="lead">${esc(t.description || "Listed in the AI Tech Stack guide. Not yet described in the directory.")}</p></div></div>
      <div class="dact">${t.website ? `<a class="btn pri" href="${esc(t.website)}" target="_blank" rel="noopener">Visit website ↗</a>` : ""}${t.github ? `<a class="btn" href="${esc(t.github)}" target="_blank" rel="noopener">GitHub${t.stars ? ` · ★ ${kStars(t.stars)}` : ""} ↗</a>` : ""}<a class="btn" href="#top">All tools</a></div>
      ${t.archived ? `<div class="block warn"><b>Note:</b> its GitHub repository is archived, so check the project's current status before you depend on it.</div>` : ""}
      <div class="dcols"><div>
        ${cats.length ? `<div class="block"><h2>Where it fits in the stack</h2><ul>${cats.map(c => `<li><b>Stage ${c.stage}, ${esc(c.name)}:</b> ${esc(c.purpose)}. The guide's first pick here is ${esc(c.startWith)}.</li>`).join("")}</ul></div>` : ""}
        ${alts.length ? `<div class="block"><h2>Alternatives and related tools</h2><div class="dgrid">${alts.map(card).join("")}</div></div>` : ""}
        ${ws.length ? `<div class="block"><h2>Mentioned in the guide</h2><ul>${ws.map(w => `<li><a href="${esc(w.href)}">${esc(w.section)}</a>: ${esc(w.title)}</li>`).join("")}</ul></div>` : ""}
      </div><div>
        <div class="block"><h2>At a glance</h2><dl class="facts">${fact("Category", esc(t.directory))}${fact("Type", esc(KIND[t.kind] || t.kind))}${fact("Pricing", esc(t.pricing))}${fact("Licence", esc(t.license))}${fact("Hosting", esc(t.hosting))}${fact("Cost", esc(t.cost))}${fact("Enterprise ready", esc(t.readiness))}${fact("Learning stage", esc(t.stages.map(s => `${s}. ${d.stages[s - 1]?.name}`).join("; ")))}${fact("GitHub stars", t.stars ? t.stars.toLocaleString("en-US") : "")}${fact("Last commit", esc(t.lastCommit))}${fact("Also called", esc((t.aliases || []).join(", ")))}${fact("Checked", esc(t.verified))}</dl></div>
        ${rs.length ? `<div class="block"><h2>Used by these roles</h2><ul>${rs.map(r => `<li>${esc(r)}</li>`).join("")}</ul></div>` : ""}
      </div></div>`;
  }

  // ---------- routing ----------
  function route() {
    const h = location.hash.slice(1);
    const isTool = h.startsWith("tool-");
    $("dirview").hidden = isTool; $("detail").hidden = !isTool;
    if (isTool) { detail(h.slice(5)); const t = ALL.find(x => x.id === h.slice(5)); document.title = `${t ? t.name : "Tool"} · AI Tools Directory`; scrollTo(0, 0); }
    else { document.title = "AI Tools Directory · AI Tech Stack"; }
  }
  addEventListener("hashchange", route);
  addEventListener("claude:export", e => e.detail.setRows("#dgrid", filtered(false).map(t => ({ Tool: t.name, Category: t.directory, Type: KIND[t.kind] || t.kind, Pricing: t.pricing, Description: t.description, Website: t.website || "", GitHub: t.github || "", Stars: t.stars || "" }))));
  drawGrid(); route();
}
}
