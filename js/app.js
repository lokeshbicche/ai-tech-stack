// AI Tech Stack: loads every section's content from data/*.json and renders the page.
// Edit the JSON files to change content; this script only handles layout and behaviour.
{
const $ = id => document.getElementById(id);
const esc = x => String(x ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};
const FILES = ["stages","categories","technologies","sdlc","roles","ai-types","projects","architecture-patterns","industries","learning","governance","pricing","glossary","global-stack","references","changelog"];

Promise.all(FILES.map(f => fetch(`data/${f}.json`).then(r => { if (!r.ok) throw new Error(`data/${f}.json (${r.status})`); return r.json(); })))
  .then(all => { const d = {}; FILES.forEach((f, i) => d[f] = all[i]); start(d); })
  .catch(e => { $("sum").textContent = `Could not load the page data: ${e.message}. Try reloading.`; });

function start(d) {
  // ---------- master catalog ----------
  const T = d.technologies.items;
  const byName = new Map();
  for (const t of T) { byName.set(t.name.toLowerCase(), t); for (const a of t.aliases || []) byName.set(a.toLowerCase(), t); }
  const catById = new Map(d.categories.map(c => [c.id, c]));
  const stageName = n => d.stages[n - 1]?.name || "";
  const seen = new Map(); // tech id -> [{section, title, anchor}]
  const note = (name, where) => {
    const t = byName.get(String(name).toLowerCase()); if (!t || !where) return t;
    const l = seen.get(t.id) || []; if (!l.some(w => w.section === where.section && w.title === where.title)) l.push(where); seen.set(t.id, l); return t;
  };
  const chip = (name, where, hit) => {
    const t = note(name, where);
    return t ? `<button type="button" class="chip${hit ? " hit" : ""}" data-t="${esc(t.id)}">${esc(name)}</button>` : `<span class="chip${hit ? " hit" : ""}">${esc(name)}</span>`;
  };
  const chips = (list, where) => `<div class="chips">${list.map(n => chip(n, where)).join("")}</div>`;
  const uses = (rows, where, k1 = "task", k2 = "tools") => `<div class="uses">${rows.map(r => `<div class="use"><b>${esc(r[k1])}</b>${chips(r[k2], where)}</div>`).join("")}</div>`;
  const start = s => `<div class="start"><span>Start with</span><b>${esc(s)}</b></div>`;

  // ---------- stages and category grid ----------
  const S = d.stages, C = d.categories;
  const max = Math.max(...S.map(s => C.filter(c => c.stage === s.id).length));
  let stage = store.get("aits", {}).stage || 0, startOnly = !!store.get("aits", {}).startOnly, q = "";
  const total = C.reduce((a, c) => a + c.items.length, 0);
  $("read").innerHTML = [[S.length, "learning stages"], [C.length, "categories"], [total, "tools and techniques"]].map(([b, s]) => `<div><b>${b}</b><span>${s}</span></div>`).join("");
  for (const c of C) for (const n of c.items) note(n, { section: "Stages", title: `${c.name} (stage ${c.stage})`, anchor: "scale" });
  function drawScale() {
    $("scale").innerHTML = S.map(s => { const n = C.filter(c => c.stage === s.id).length; return `<button class="stage" data-i="${s.id}" aria-pressed="${stage === s.id}" title="${esc(s.desc)}"><span class="n">Stage ${s.id}</span><span class="t">${esc(s.name)}</span><span class="c">${n} categories</span><span class="bar"><i style="width:${n / max * 100}%"></i></span></button>`; }).join("");
  }
  function draw() {
    store.set("aits", { stage, startOnly });
    drawScale();
    $("startOnly").setAttribute("aria-pressed", startOnly);
    const ql = q.trim().toLowerCase();
    const rows = C.filter(c => (!stage || c.stage === stage) && (!ql || [c.name, c.purpose, c.startWith, ...c.items].some(x => x.toLowerCase().includes(ql))));
    const where = stage ? `Stage ${stage}, ${stageName(stage)}` : "All stages";
    $("sum").textContent = `${where}: ${rows.length} ${rows.length === 1 ? "category" : "categories"}${ql ? ` matching "${q.trim()}"` : ""}`;
    $("grid").innerHTML = rows.length ? rows.map(c => {
      const cs = startOnly ? "" : `<div class="chips">${c.items.map(t => chip(t, null, ql && t.toLowerCase().includes(ql))).join("")}</div>`;
      return `<article class="cat"><header><h3>${esc(c.name)}</h3><span class="st">Stage ${c.stage}</span></header><p class="for">${esc(c.purpose)}</p>${start(c.startWith)}${cs}</article>`;
    }).join("") : `<div class="empty">No category matches. See the results from other sections above, or pick All stages.</div>`;
    drawSearch(ql);
  }
  $("scale").addEventListener("click", e => { const b = e.target.closest(".stage"); if (!b) return; const i = +b.dataset.i; stage = stage === i ? 0 : i; draw(); });
  $("q").addEventListener("input", e => { q = e.target.value; draw(); });
  $("startOnly").addEventListener("click", () => { startOnly = !startOnly; draw(); });
  $("all").addEventListener("click", () => { stage = 0; draw(); });
  addEventListener("claude:export", e => e.detail.setRows("#grid", C.map(c => ({ Stage: `${c.stage}. ${stageName(c.stage)}`, Category: c.name, "Used for": c.purpose, "Start with": c.startWith, Tools: c.items.join(", ") }))));

  // ---------- types of AI and capability levels ----------
  $("tyg").innerHTML = d["ai-types"].types.map((t, i) => `<article class="cat"><header><h3>${i + 1}. ${esc(t.name)}</h3><span class="st">${esc(t.when)}</span></header><p class="for">${esc(t.desc)}</p><p class="from">Used for: <b>${esc(t.usedFor)}</b></p>${start(t.startWith)}${uses(t.stack, { section: "Types of AI", title: t.name, anchor: "ty" }, "layer", "tools")}</article>`).join("");
  $("lvg").innerHTML = d["ai-types"].levels.map(t => `<article class="cat"><header><h3>${esc(t.abbr)}: ${esc(t.name)}</h3><span class="st">${esc(t.status)}</span></header><p class="for">${esc(t.desc)}</p><div class="start"><span>Tech stack</span><b>${esc(t.stackSummary)}</b></div>${uses(t.stack, { section: "ANI to ASI", title: t.abbr, anchor: "lv" }, "layer", "tools")}</article>`).join("");

  // ---------- AI-SDLC ----------
  $("phases").innerHTML = d.sdlc.phases.map(p => `<div class="phase"><b>AI-DLC ${esc(p.name)}</b><span>${esc(p.desc)}</span></div>`).join("");
  $("sdlc").innerHTML = d.sdlc.steps.map((s, i) => `<article class="cat"><header><h3>${i + 1}. ${esc(s.name)}</h3><span class="st">AI-DLC ${esc(s.phase)}</span></header><p class="for">${esc(s.does)}</p>${start(s.startWith)}${chips(s.tools, { section: "AI-SDLC", title: s.name, anchor: "sh" })}</article>`).join("");

  // ---------- tools by IT role ----------
  const R = d.roles.itRoles;
  let role = +store.get("aitsRole", 0); if (!R[role]) role = 0;
  R.forEach(r => r.uses.forEach(u => u.tools.forEach(n => note(n, { section: "By role", title: r.name, anchor: "ro" }))));
  function drawRole() {
    store.set("aitsRole", role);
    $("roles").innerHTML = R.map((r, i) => `<button class="btn" data-r="${i}" aria-pressed="${i === role}">${esc(r.name)}</button>`).join("");
    const r = R[role];
    $("rolecard").innerHTML = `<header><h3>${esc(r.name)}</h3><span class="st">${esc(r.group)}</span></header><p class="for">${esc(r.does)}</p>${start(r.startWith)}${uses(r.uses, null)}`;
  }
  $("roles").addEventListener("click", e => { const b = e.target.closest("[data-r]"); if (!b) return; role = +b.dataset.r; drawRole(); });
  drawRole();

  // ---------- new AI roles ----------
  const NR = d.roles.aiRoles; let nrw = "All";
  NR.forEach(r => r.stack.forEach(n => note(n, { section: "New AI roles", title: r.name, anchor: "nr" })));
  function drawNew() {
    $("nrf").innerHTML = ["All", "Here now", "Emerging", "Next wave"].map(w => `<button class="btn" data-w="${w}" aria-pressed="${w === nrw}">${w}${w === "All" ? "" : ` (${NR.filter(r => r.when === w).length})`}</button>`).join("");
    $("nrg").innerHTML = NR.filter(r => nrw === "All" || r.when === nrw).map(r => `<article class="cat"><header><h3>${esc(r.name)}</h3><span class="st">${esc(r.when)}</span></header><p class="for">${esc(r.does)}</p><p class="from">Move in from: <b>${esc(r.from)}</b></p>${start(r.startWith)}${chips(r.stack, null)}</article>`).join("");
  }
  $("nrf").addEventListener("click", e => { const b = e.target.closest("[data-w]"); if (!b) return; nrw = b.dataset.w; drawNew(); });
  drawNew();

  // ---------- career paths, projects, patterns, industries ----------
  $("cpg").innerHTML = d.roles.careerPaths.map(c => `<article class="cat"><header><h3>${esc(c.from)} → ${esc(c.to)}</h3></header><p class="from">Typical time: <b>${esc(c.time)}</b></p><ol class="steps">${c.steps.map(x => `<li>${esc(x)}</li>`).join("")}</ol></article>`).join("");
  $("pjg").innerHTML = d.projects.map(p => `<article class="cat"><header><h3>${esc(p.name)}</h3><span class="st">Stage ${p.stage} · ${esc(p.level)}</span></header><p class="for">${esc(p.desc)}</p>${chips(p.stack, { section: "Projects", title: p.name, anchor: "pj" })}</article>`).join("");
  $("ptg").innerHTML = d["architecture-patterns"].map(p => `<article class="cat"><header><h3>${esc(p.name)}</h3></header><p class="for">${esc(p.what)}</p><p class="from">Use when: <b>${esc(p.useWhen)}</b></p><p class="from">Avoid when: <b>${esc(p.avoidWhen)}</b></p>${chips(p.tools, { section: "Patterns", title: p.name, anchor: "pt" })}</article>`).join("");
  $("ing").innerHTML = d.industries.map(p => `<article class="cat"><header><h3>${esc(p.name)}</h3></header><p class="for">${esc(p.useCases)}</p><p class="from">Patterns: <b>${esc(p.patterns)}</b></p>${chips(p.tools, { section: "Industries", title: p.name, anchor: "in" })}<p class="from">Watch out: <b>${esc(p.watchOut)}</b></p></article>`).join("");

  // ---------- learning ----------
  $("leg").innerHTML = d.learning.map(l => { const w = { section: "Learn", title: l.track, anchor: "le" }; return `<article class="cat"><header><h3>${esc(l.track)}</h3></header><p class="from">Courses</p>${chips(l.courses, w)}<p class="from">Books</p>${chips(l.books, w)}<p class="from">Certifications</p>${chips(l.certifications, w)}</article>`; }).join("");

  // ---------- governance ----------
  const G = d.governance;
  $("gvg").innerHTML = G.regulations.map(g => `<article class="cat"><header><h3>${esc(g.name)}</h3><span class="st">${esc(g.region)}</span></header><p class="for">${esc(g.what)}</p><p class="from">Key dates: <b>${esc(g.dates)}</b></p><p class="from"><a href="${esc(g.source)}" target="_blank" rel="noopener">Official source</a> · reviewed ${esc(fmtDate(G.reviewed))}</p></article>`).join("");
  const CK = G.checklist; const ck = store.get("aitsCk", {});
  const ckCount = () => { $("ckn").textContent = `${CK.filter((_, i) => ck[i]).length} of ${CK.length} done`; };
  $("ckl").innerHTML = CK.map((x, i) => `<li><label><input type="checkbox" id="ck${i}" data-k="${i}"${ck[i] ? " checked" : ""}> ${esc(x)}</label></li>`).join("");
  $("ckl").addEventListener("change", e => { const k = e.target.dataset.k; if (k == null) return; ck[k] = e.target.checked; store.set("aitsCk", ck); ckCount(); });
  ckCount();

  // ---------- cost ----------
  const P = d.pricing, MP = P.models;
  const usd = v => "$" + v.toLocaleString("en-US", { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 3 });
  const mx = Math.max(...MP.map(m => m.output));
  $("mpb").innerHTML = MP.map(m => `<div class="brow"><span><b>${esc(m.model)}</b> <small>${esc(m.provider)}${m.modelId ? ` · ${esc(m.modelId)}` : ""}</small></span><span class="track"><i style="width:${Math.max(m.output / mx * 100, 1)}%"></i></span><span>${usd(m.input)} in${m.cachedInput == null ? "" : ` · ${usd(m.cachedInput)} cached`} · ${usd(m.output)} out</span></div>`).join("");
  $("srcs").innerHTML = Object.values(P.sources).map(s => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)}</a></li>`).join("") + P.notes.map(n => `<li>${esc(n)}</li>`).join("");
  const gmx = Math.max(...P.gpus.items.map(g => g.price));
  $("gpb").innerHTML = P.gpus.items.map(g => `<div class="brow"><span><b>${esc(g.name)}</b></span><span class="track"><i style="width:${g.price / gmx * 100}%"></i></span><span>${usd(g.price)} per hour</span></div>`).join("");
  $("cm").innerHTML = MP.map((m, i) => `<option value="${i}"${m.model === "Claude Sonnet 5.5" ? " selected" : ""}>${esc(m.model)}</option>`).join("");
  function calc() { const m = MP[+$("cm").value], r = +$("cr").value || 0, a = +$("ci").value || 0, b = +$("cn").value || 0; const mo = r * 30 * (a * m.input + b * m.output) / 1e6; $("cout").textContent = `About ${usd(+mo.toFixed(2))} a month (${usd(+(mo / 30).toFixed(2))} a day) on ${m.model}, before caching or batch discounts.`; }
  for (const id of ["cm", "cr", "ci", "cn"]) $(id).addEventListener("input", calc);
  $("calc").addEventListener("submit", e => e.preventDefault()); calc();

  // ---------- glossary ----------
  const GLS = d.glossary;
  function drawGL() { const ql = $("glq").value.trim().toLowerCase(); const r = GLS.filter(g => !ql || (g.term + " " + g.definition).toLowerCase().includes(ql)); $("gll").innerHTML = r.length ? r.map(g => `<div class="term" id="term-${esc(slug(g.term))}"><dt>${esc(g.term)}</dt><dd>${esc(g.definition)}</dd></div>`).join("") : `<div class="empty">No term matches.</div>`; }
  $("glq").addEventListener("input", drawGL); drawGL();

  // ---------- global stack, references, changelog ----------
  $("layers").innerHTML = d["global-stack"].map((l, i) => `<div class="layer${l.universalAIOS ? " os" : ""}"><b>${i + 1}. ${esc(l.name)}</b><span>${esc(l.examples)}</span></div>`).join("");
  $("refs").innerHTML = d.references.map((r, i) => `<li><span class="p">${i + 1}</span><div>${r.url ? `<a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.name)}</a>` : `<b>${esc(r.name)}</b>`}<small>${esc(r.desc)}</small></div></li>`).join("");
  $("log").innerHTML = d.changelog.map(c => `<li><b>Version ${esc(c.version)}</b> <span class="sum">${esc(fmtDate(c.date))}</span><ul>${c.changes.map(x => `<li>${esc(x)}</li>`).join("")}</ul></li>`).join("");

  // ---------- comparison from the master catalog ----------
  const licType = l => !l ? "" : /proprietary/i.test(l) && !/MIT|Apache|BSD/i.test(l) ? "prop" : /source-available|core|commercial|proprietary/i.test(l) ? "mixed" : "open";
  const groupOf = t => t.group || (t.categories[0] ? catById.get(t.categories[0])?.name : "") || "Other sections";
  const groups = [...new Set(T.filter(t => t.group).map(t => t.group))];
  const fillGroups = () => { const all = $("tcs").value === "a"; const gs = all ? [...new Set(T.map(groupOf))].sort() : groups; $("tcf").innerHTML = `<option value="">All</option>` + gs.map(g => `<option>${esc(g)}</option>`).join(""); };
  $("tcst").innerHTML = `<option value="">Any</option>` + S.map(s => `<option value="${s.id}">${s.id}. ${esc(s.name)}</option>`).join("");
  let tcRows = [];
  function drawTC() {
    const all = $("tcs").value === "a", g = $("tcf").value, st = +$("tcst").value, lt = $("tcl").value, rd = $("tcr").value, nq = $("tcq").value.trim().toLowerCase();
    tcRows = T.filter(t => (all || t.license) && (!g || groupOf(t) === g) && (!st || t.stages.includes(st)) && (!lt || licType(t.license) === lt) && (!rd || t.readiness === rd) && (!nq || t.name.toLowerCase().includes(nq)));
    $("tcn").textContent = `${tcRows.length} of ${T.length} catalog entries`;
    $("tcb").innerHTML = tcRows.map(t => `<tr><td><button type="button" class="chip" data-t="${esc(t.id)}">${esc(t.name)}</button></td><td>${esc(groupOf(t))}</td><td>${esc(t.stages.join(", ") || "–")}</td><td>${esc(t.license || "Not yet classified")}</td><td>${esc(t.hosting || "–")}</td><td>${esc(t.cost || "–")}</td><td>${esc(t.readiness || "–")}</td></tr>`).join("");
  }
  $("tcs").addEventListener("change", () => { fillGroups(); drawTC(); });
  for (const id of ["tcf", "tcst", "tcl", "tcr"]) $(id).addEventListener("change", drawTC);
  $("tcq").addEventListener("input", drawTC);
  $("tccopy").addEventListener("click", async () => {
    const cols = ["name", "group", "stages", "license", "hosting", "cost", "readiness", "verified"];
    const cell = v => `"${String(Array.isArray(v) ? v.join(" ") : v ?? "").replace(/"/g, '""')}"`;
    const csv = [cols.join(","), ...tcRows.map(t => cols.map(c => cell(c === "group" ? groupOf(t) : t[c])).join(","))].join("\n");
    try { await navigator.clipboard.writeText(csv); $("tccopy").textContent = `Copied ${tcRows.length} rows`; } catch (e) { $("tccopy").textContent = "Copy was blocked"; }
    setTimeout(() => { $("tccopy").textContent = "Copy as CSV"; }, 2500);
  });
  fillGroups(); drawTC();

  // ---------- tool detail dialog ----------
  const dlg = $("dlg");
  function openTech(id) {
    const t = T.find(x => x.id === id); if (!t) return;
    const cats = t.categories.map(c => catById.get(c)).filter(Boolean);
    const where = seen.get(t.id) || [];
    const row = (k, v) => v ? `<dt>${esc(k)}</dt><dd>${v}</dd>` : "";
    $("dlgb").innerHTML = `<h3 id="dlgt">${esc(t.name)}</h3>${t.directory ? `<p><a class="btn" href="tools.html#tool-${esc(t.id)}">Open in the tools directory</a></p>` : ""}<p class="sum">${t.aliases ? `Also called ${esc(t.aliases.join(", "))}. ` : ""}${t.license ? `Classified ${esc(fmtDate(t.verified))}.` : "Not yet classified in the comparison."}</p>
      <dl>${row("Learning stage", esc(t.stages.map(s => `${s}. ${stageName(s)}`).join("; ")))}${row("Categories", esc(cats.map(c => c.name).join("; ")))}${row("Comparison group", esc(t.group))}${row("Licence", esc(t.license))}${row("Hosting", esc(t.hosting))}${row("Cost", esc(t.cost))}${row("Enterprise ready", esc(t.readiness))}</dl>
      ${cats.length ? `<p class="from">What its category is for</p><ul>${cats.map(c => `<li><b>${esc(c.name)}:</b> ${esc(c.purpose)}. Start with ${esc(c.startWith)}.</li>`).join("")}</ul>` : ""}
      ${where.length ? `<p class="from">Also appears in</p><ul>${where.map(w => `<li><a href="#${esc(w.anchor)}" data-close>${esc(w.section)}</a>: ${esc(w.title)}</li>`).join("")}</ul>` : ""}`;
    if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-t]"); if (b) { openTech(b.dataset.t); return; }
    if (e.target.closest("[data-close]")) dlg.close();
  });
  dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });

  // ---------- global search ----------
  const IDX = [];
  const add = (section, anchor, title, text) => IDX.push({ section, anchor, title, text: (title + " " + text).toLowerCase() });
  d["ai-types"].types.forEach(t => add("Types of AI", "ty", t.name, t.desc + " " + t.usedFor));
  d["ai-types"].levels.forEach(t => add("ANI to ASI", "lv", `${t.abbr}: ${t.name}`, t.desc));
  d.sdlc.steps.forEach(s => add("AI-SDLC", "sh", s.name, s.does + " " + s.tools.join(" ")));
  R.forEach(r => add("By role", "ro", r.name, r.does + " " + r.uses.map(u => u.task + " " + u.tools.join(" ")).join(" ")));
  NR.forEach(r => add("New AI roles", "nr", r.name, r.does + " " + r.from + " " + r.stack.join(" ")));
  d.roles.careerPaths.forEach(c => add("Career paths", "cp", `${c.from} → ${c.to}`, c.steps.join(" ")));
  d.projects.forEach(p => add("Projects", "pj", p.name, p.desc + " " + p.stack.join(" ")));
  d["architecture-patterns"].forEach(p => add("Patterns", "pt", p.name, [p.what, p.useWhen, p.avoidWhen, ...p.tools].join(" ")));
  d.industries.forEach(p => add("Industries", "in", p.name, [p.useCases, p.patterns, p.watchOut, ...p.tools].join(" ")));
  d.learning.forEach(l => add("Learn", "le", l.track, [...l.courses, ...l.books, ...l.certifications].join(" ")));
  G.regulations.forEach(g => add("Governance", "gv", g.name, g.region + " " + g.what + " " + g.dates));
  GLS.forEach(g => add("Glossary", "gl", g.term, g.definition));
  d["global-stack"].forEach(l => add("Global stack", "gh", l.name, l.examples));
  d.references.forEach(r => add("References", "rh", r.name, r.desc));
  function drawSearch(ql) {
    const box = $("gres");
    if (!ql) { box.hidden = true; box.innerHTML = ""; return; }
    const techs = T.filter(t => t.name.toLowerCase().includes(ql) || (t.aliases || []).some(a => a.toLowerCase().includes(ql))).slice(0, 24);
    const hits = IDX.filter(x => x.text.includes(ql)).slice(0, 40);
    box.hidden = false;
    box.innerHTML = (techs.length ? `<h3>Tools and techniques (${techs.length}${techs.length === 24 ? "+" : ""})</h3><div class="chips">${techs.map(t => `<button type="button" class="chip" data-t="${esc(t.id)}">${esc(t.name)}</button>`).join("")}</div>` : "")
      + (hits.length ? `<h3 style="margin-top:12px">In other sections (${hits.length}${hits.length === 40 ? "+" : ""})</h3><ul>${hits.map(h => `<li><a href="#${h.anchor}">${esc(h.title)}</a><small>${esc(h.section)}</small></li>`).join("")}</ul>` : "")
      || `<p class="sum">Nothing else matches "${esc(ql)}".</p>`;
  }

  draw();
  if (location.hash) { const el = document.getElementById(location.hash.slice(1)); if (el) el.scrollIntoView(); }
}

function slug(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
function fmtDate(s) { if (!s) return ""; const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }); }
}
