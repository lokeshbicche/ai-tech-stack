// Checks that every data file parses and every tool named in a section exists in the master catalog.
// Run: node tests/validate.mjs
import { readFileSync, readdirSync } from "node:fs";
const dir = new URL("../data/", import.meta.url);
const d = {}; let bad = 0;
for (const f of readdirSync(dir).filter(f => f.endsWith(".json"))) {
  try { d[f.replace(".json", "")] = JSON.parse(readFileSync(new URL(f, dir))); } catch (e) { console.error(`✗ ${f}: ${e.message}`); bad++; }
}
const names = new Set(); for (const t of d.technologies.items) { names.add(t.name.toLowerCase()); (t.aliases || []).forEach(a => names.add(a.toLowerCase())); }
const ids = d.technologies.items.map(t => t.id); if (new Set(ids).size !== ids.length) { console.error("✗ duplicate technology ids"); bad++; }
const need = [];
d.categories.forEach(c => need.push(...c.items));
d.sdlc.steps.forEach(s => need.push(...s.tools));
d.roles.itRoles.forEach(r => r.uses.forEach(u => need.push(...u.tools)));
d.roles.aiRoles.forEach(r => need.push(...r.stack));
d["ai-types"].types.forEach(t => t.stack.forEach(s => need.push(...s.tools)));
d["ai-types"].levels.forEach(t => t.stack.forEach(s => need.push(...s.tools)));
d.projects.forEach(p => need.push(...p.stack));
d["architecture-patterns"].forEach(p => need.push(...p.tools));
d.industries.forEach(p => need.push(...p.tools));
d.learning.forEach(l => need.push(...l.courses, ...l.books, ...l.certifications));
const missing = [...new Set(need.filter(n => !names.has(n.toLowerCase())))];
if (missing.length) { console.error(`✗ not in technologies.json: ${missing.join(", ")}`); bad++; }
for (const t of d.technologies.items.filter(t => t.directory)) for (const k of ["description", "pricing", "kind", "website"]) if (!t[k]) { console.error(`✗ directory entry ${t.name} has no ${k}`); bad++; }
for (const r of d.references) if (!r.url) { console.error(`✗ reference without a link: ${r.name}`); bad++; }
for (const m of d.pricing.models) if (!d.pricing.sources[m.source]) { console.error(`✗ price without a source: ${m.model}`); bad++; }
for (const c of d.categories) if (!d.stages.some(s => s.id === c.stage)) { console.error(`✗ bad stage on ${c.name}`); bad++; }
console.log(bad ? `${bad} problem(s)` : `✓ ${Object.keys(d).length} data files OK, ${d.technologies.items.length} catalog entries, ${need.length} references checked`);
process.exit(bad ? 1 : 0);
