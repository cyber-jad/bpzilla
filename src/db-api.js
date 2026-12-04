/**
 * The archive's query API. The factory records never leave the Worker: the browser asks a question (one chassis
 * number, one page of a list, one decode) and gets the answer, not the table. Everything here runs the same
 * database and decoder code the browser used to run (src/server-db.js, built by build_server_db.js).
 *
 *   GET  /api/db/meta   model list, counts and the aggregate tables (no individual records)
 *   POST /api/db        { fn, args } for one of the allowed record-level calls below
 *
 * Record-level calls are limited per address, and by a daily row budget, so the table cannot be walked.
 */
import { JDM_DATABASE as DB, MODEL_DECODER as MD, RARITY_CALCULATOR as RC, bindAssets, loadLog } from './server-db.js';

const MAX_PAGE_SIZE = 25;
const MAX_HITS = 25;
const DAILY_ROWS = 500;           // records one address may receive in a day (lookups count 1 each, a list page counts its rows)
const JSON_HEADERS = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' };

const json = (v, status = 200, extra = {}) => new Response(JSON.stringify(v), { status, headers: { ...JSON_HEADERS, ...extra } });

let loading = null, loadInfo = null;
async function ready(env) {
  if (DB._loaded) return;
  bindAssets(env.ASSETS);
  if (!loading) { const t0 = Date.now(); loading = DB.loadFastData().finally(() => { loading = null; loadInfo = { totalMs: Date.now() - t0, files: loadLog.slice() }; }); }
  await loading;
  if (!DB._totalRecords) throw new Error('archive not loaded');
}

const str = (v, n) => String(v == null ? '' : v).slice(0, n);
const MODEL_ID = /^[A-Z0-9_]{2,20}$/;
const modelId = (v) => { const s = str(v, 20).toUpperCase(); if (!MODEL_ID.test(s) || !DB.models[s]) throw new Error('unknown model'); return s; };
const word = (v, n = 60) => str(v, n);

// A record is sent with its decoded build attached, so the page never needs the decoder's evidence tables.
const withBuild = (r, full) => {
  if (!r || typeof r !== 'object') return r;
  const out = { ...r };
  try { out.build = MD.explainBuild(r); } catch { out.build = null; }
  if (full) { try { out.decoded = r.modelCode ? MD.decode(r.modelCode) : null; } catch { out.decoded = null; } }
  return out;
};

// Each entry: clean the arguments, run the call, and say how many records the answer discloses.
const CALLS = {
  findChassis: { args: (a) => [word(a[0], 40)], run: (x) => (DB.findChassis(x) || []).slice(0, MAX_HITS).map((r) => withBuild(r, true)) },
  resolveChassis: { args: (a) => [word(a[0], 40)], run: (x) => withBuild(DB.resolveChassis(x) || null, true) },
  getVirtualPage: {
    args: (a) => {
      const p = a[0] || {};
      return [{
        modelId: p.modelId && /^ALL/.test(String(p.modelId)) ? str(p.modelId, 20) : modelId(p.modelId),
        page: Math.max(1, Math.min(2000, parseInt(p.page, 10) || 1)),
        pageSize: Math.max(1, Math.min(MAX_PAGE_SIZE, parseInt(p.pageSize, 10) || 25)),
        search: word(p.search, 40),
        seriesFilter: word(p.seriesFilter || 'ALL'), gradeFilter: word(p.gradeFilter || 'ALL'), colorFilter: word(p.colorFilter || 'ALL'),
        yearFilter: word(p.yearFilter || 'ALL'), transmissionFilter: word(p.transmissionFilter || 'ALL'),
        sortField: word(p.sortField || '', 30), sortAsc: p.sortAsc !== false
      }];
    },
    run: (x) => DB.getVirtualPage(x)
  },
  countMatching: {
    args: (a) => { const c = a[1] || {}; return [modelId(a[0]), { trim: word(c.trim), colorCode: word(c.colorCode, 12), options: Array.isArray(c.options) ? c.options.slice(0, 30).map((o) => word(o, 40)) : [], year: word(c.year, 8), transmission: word(c.transmission, 20) }]; },
    run: (m, c) => DB.countMatching(m, c)
  },
  calculateRarity: {
    args: (a) => { const c = a[0] || {}; return [{ modelId: modelId(c.modelId), trim: word(c.trim), colorCode: word(c.colorCode, 12), options: Array.isArray(c.options) ? c.options.slice(0, 30).map((o) => word(o, 40)) : [], year: word(c.year, 8), transmission: word(c.transmission, 20) }]; },
    run: (c) => RC.calculateRarity(c)
  },
  explainBuild: { args: (a) => [a[0] && typeof a[0] === 'object' ? a[0] : {}], run: (r) => MD.explainBuild(r) },
  topCodesFor: { args: (a) => [modelId(a[0]), Math.max(1, Math.min(20, parseInt(a[1], 10) || 8))], run: (m, n) => MD.topCodesFor(m, n) },
  decode: { args: (a) => [word(a[0], 40)], run: (c) => MD.decode(c) },
  profile: { args: (a) => [word(a[0], 40)], run: (c) => MD.profile(c) },
  siblings: { args: (a) => [word(a[0], 40), Math.max(1, Math.min(20, parseInt(a[1], 10) || 10))], run: (c, n) => MD.siblings(c, n) }
};

// How many individual records an answer hands over, for the daily budget.
function rowsIn(fn, out) {
  if (fn === 'getVirtualPage') return (out && out.rows && out.rows.length) || (out && out.records && out.records.length) || 1;
  if (fn === 'findChassis') return Array.isArray(out) ? Math.max(1, out.length) : 1;
  if (fn === 'resolveChassis') return 1;
  return 0;
}

const clientIp = (request) => request.headers.get('CF-Connecting-IP') || 'unknown';

async function minuteOk(env, request) {
  try {
    if (env.DB_RATE_LIMIT && !(await env.DB_RATE_LIMIT.limit({ key: clientIp(request) })).success) return false;
  } catch { /* a limiter having a bad day must not take the archive down */ }
  return true;
}

// One small Durable Object per address keeps that address's running total for the day.
export class RowBudget {
  constructor(state) { this.state = state; }
  async fetch(request) {
    const { cost, limit } = await request.json();
    const day = new Date().toISOString().slice(0, 10);
    const saved = (await this.state.storage.get('d')) || { day, used: 0 };
    const cur = saved.day === day ? saved : { day, used: 0 };
    if (cur.used >= limit) return Response.json({ ok: false });
    cur.used += cost;
    await this.state.storage.put('d', cur);
    return Response.json({ ok: true, used: cur.used });
  }
}

// Spends `cost` records from today's allowance for this address. False when it is used up.
async function spend(env, request, cost) {
  if (!env.ROW_BUDGET || cost <= 0) return true;
  try {
    const stub = env.ROW_BUDGET.get(env.ROW_BUDGET.idFromName(clientIp(request)));
    const res = await stub.fetch('https://budget.internal/', { method: 'POST', body: JSON.stringify({ cost, limit: DAILY_ROWS }) });
    return (await res.json()).ok !== false;
  } catch { return true; }   // fail open: a counter having a bad day must not take the archive down
}

export function buildMeta() {
  const ids = Object.keys(DB.models);
  const per = (f) => Object.fromEntries(ids.map((id) => { try { return [id, f(id)]; } catch { return [id, null]; } }));
  const gens = MD.generations();
  return JSON.stringify({
    models: DB.models,
    counts: Object.fromEntries(Object.entries(DB._byPrefix || {}).map(([k, v]) => [k, (v && v.length) || 0])),
    totalRecords: DB._totalRecords,
    stats: per((id) => DB.getModelStats(id)),
    recordCounts: per((id) => DB.getModelRecordCount(id)),
    filterValues: per((id) => DB.getFilterValues(id)),
    matrix: per((id) => DB.getGradeColorMatrix(id)),
    optionCatalog: per((id) => DB.getOptionCatalog(id)),
    allColors: DB.getAllColorsBreakdown(),
    legends: Object.fromEntries(ids.map((id) => [id, !!DB.isLegend(id)])),
    generations: gens,
    keyTables: Object.fromEntries((gens || []).map((g) => { const k = (g && g.gen) || g; try { return [k, MD.keyTable(k)]; } catch { return [k, null]; } })),
    compareSamples: Object.fromEntries(['BNR34-000055', 'BNR34-000101', 'BNR34-000500', 'BNR34-402800', 'ER34-001250', 'ER34-018920', 'BCNR33-000142', 'BCNR33-007890', 'BNR32-000088', 'HCR32-045210', 'HR33-004200', 'HNR32-003210', 'ECR33-002310'].map((v) => [v, DB.resolveChassis(v) || null]).filter(([, r]) => r)),
    layouts: Object.fromEntries(Object.keys(MD.LAYOUTS || {}).map((k) => [k, true])),
    codeCount: (MD.buildIndex() && MD.buildIndex().codeInfo.size) || 0
  });
}

export async function handleDb(request, env, url) {
  const sameSite = request.headers.get('Sec-Fetch-Site');
  if (sameSite && sameSite !== 'same-origin') return json({ error: 'not available' }, 403);
  // The model list and aggregate tables are worked out ahead of time (build_meta.js), so this needs no database.
  if (url.pathname === '/api/db/meta' && request.method === 'GET') {
    const res = await env.ASSETS.fetch('https://assets.internal/data/meta.json');
    if (!res.ok) return json({ error: 'not available' }, 503);
    return new Response(res.body, { headers: { ...JSON_HEADERS, 'Cache-Control': 'public, max-age=3600' } });
  }
  const first = /^\/api\/db\/first\/([A-Z0-9_]{2,20})$/.exec(url.pathname);
  if (first && request.method === 'GET') {
    const res = await env.ASSETS.fetch('https://assets.internal/data/first/' + first[1] + '.json');
    if (!res.ok) return json({ error: 'not found' }, 404);
    return new Response(res.body, { headers: { ...JSON_HEADERS, 'Cache-Control': 'public, max-age=3600' } });
  }
  try { await ready(env); } catch (e) { return json({ error: 'The archive is starting up. Try again in a moment.' }, 503, { 'Retry-After': '5' }); }

  if (url.pathname === '/api/db/timing') return json(loadInfo || {});
  if (url.pathname !== '/api/db' || request.method !== 'POST') return json({ error: 'not found' }, 404);

  let body; try { body = await request.json(); } catch { return json({ error: 'bad request' }, 400); }
  const spec = CALLS[body && body.fn];
  if (!spec) return json({ error: 'unknown call' }, 400);
  let args; try { args = spec.args(Array.isArray(body.args) ? body.args : []); } catch (e) { return json({ error: 'bad arguments' }, 400); }

  if (!(await minuteOk(env, request))) return json({ error: 'Too many requests. Slow down and try again in a minute.' }, 429, { 'Retry-After': '60' });
  let out; try { out = spec.run(...args); } catch (e) { return json({ error: 'lookup failed' }, 500); }
  if (!(await spend(env, request, rowsIn(body.fn, out)))) return json({ error: 'Daily lookup limit reached for this address. Come back tomorrow, or ask for the data: contact@gtr-registry.org.' }, 429, { 'Retry-After': '3600' });
  return json({ result: out === undefined ? null : out });
}
