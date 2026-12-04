// Writes public/data/meta.json: the model list and aggregate tables the page needs before it asks any question.
// The Worker serves it from the asset store (never to the public directly: /data/ is closed). Run after any change
// to the records or to src/impl/*: node build_server_db.js && node build_meta.js
import fs from 'fs';
const { JDM_DATABASE } = await import('./src/server-db.js');
const { bindAssets } = await import('./src/server-db.js');
const { buildMeta } = await import('./src/db-api.js');
bindAssets({ fetch: async (u) => { const p = 'public' + new URL(u).pathname; if (!fs.existsSync(p)) return { ok: false, status: 404 }; const t = fs.readFileSync(p, 'utf8'); return { ok: true, status: 200, text: async () => t }; } });
await JDM_DATABASE.loadFastData();
const json = buildMeta();
fs.writeFileSync('public/data/meta.json', json);
console.log('wrote public/data/meta.json', json.length, 'bytes');

// The first page of each model's list, in the default order, so the table paints without waiting on the records.
fs.mkdirSync('public/data/first', { recursive: true });
let n = 0;
for (const id of Object.keys(JDM_DATABASE.models)) {
  const page = JDM_DATABASE.getVirtualPage({ modelId: id, page: 1, pageSize: 25, search: '', seriesFilter: 'ALL', gradeFilter: 'ALL', colorFilter: 'ALL', yearFilter: 'ALL', transmissionFilter: 'ALL', sortField: 'chassis', sortAsc: true });
  fs.writeFileSync('public/data/first/' + id + '.json', JSON.stringify({ result: page })); n++;
}
console.log('wrote', n, 'first-page files');
