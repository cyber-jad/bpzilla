// Writes public/data/yearBreakdown.json: per-model production by year (all models), and for the four GT-Rs a per-year
// detail (months, top colours, grades). Reads the same decoder the site uses. Run: node build_year_data.mjs
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const m = await import(path.join(ROOT, 'src/server-db.js'));
m.bindAssets({ fetch: async (u) => { const p = path.join(ROOT, 'public', new URL(u).pathname); return fs.existsSync(p) ? new Response(fs.readFileSync(p)) : new Response('', { status: 404 }); } });
const DB = m.JDM_DATABASE;
await DB.loadFastData();
const GTR = ['R35', 'BNR32', 'BCNR33', 'BNR34'];
const out = { generated: new Date().toISOString().slice(0, 10), models: {} };
for (const key of Object.keys(DB.models)) {
  const s = DB.getModelStats(key);
  if (!s) continue;
  const e = { total: s.totalCount, years: s.productionByYear.filter((y) => /^\d{4}$/.test(y.year)) };
  if (GTR.includes(key)) {
    const { col, physicalId, filterChar } = DB._resolvePhysical(key);
    const per = {};
    for (let i = 0; i < col.n; i++) {
      if (!DB._rowMatches(col, i, filterChar)) continue;
      const d = col.dict.d[col.di[i]] || '';
      const y = d.slice(0, 4);
      if (!/^\d{4}$/.test(y)) continue;
      const p = per[y] || (per[y] = { n: 0, months: {}, colors: {}, grades: {} });
      p.n++;
      if (/^\d{4}-\d{2}$/.test(d)) p.months[d.slice(5)] = (p.months[d.slice(5)] || 0) + 1;
      const c = col.dict.c[col.ci[i]] || '';
      if (c) p.colors[c] = (p.colors[c] || 0) + 1;
      const g = DB._rowGrade(col, physicalId, i);
      if (g) p.grades[g] = (p.grades[g] || 0) + 1;
    }
    e.detail = {};
    for (const [y, p] of Object.entries(per)) {
      const top = (o, k) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([x, count]) => ({ [k]: x, count }));
      e.detail[y] = {
        n: p.n,
        months: p.months,
        colors: top(p.colors, 'code').map((c) => ({ ...c, name: DB._isR35Model(key) && DB._r35PaintNames[c.code] ? DB._r35PaintNames[c.code] : (DB._paint[c.code] || (DB.colorNames[c.code] || {}).name || c.code) })),
        grades: top(p.grades, 'grade')
      };
    }
  }
  out.models[key] = e;
}
fs.writeFileSync(path.join(ROOT, 'public/data/yearBreakdown.json'), JSON.stringify(out));
console.log('models', Object.keys(out.models).length, 'bytes', fs.statSync(path.join(ROOT, 'public/data/yearBreakdown.json')).size);
for (const k of GTR) console.log(k, out.models[k].years.map((y) => y.year + ':' + y.count).join(' '));
