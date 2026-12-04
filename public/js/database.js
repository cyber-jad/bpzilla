/**
 * BPZILLA - FACTORY RECORD DATABASE (browser side)
 *
 * The records themselves are not in the browser. They live on the server (src/impl/database.js) and this file asks
 * it questions: one chassis number, one page of a list, one decode. What the page can read without asking is the
 * model list and the aggregate tables (counts, colours, grades), which come down once from /api/db/meta.
 *
 * Calls that touch individual records return promises: findChassis, resolveChassis, getVirtualPage, countMatching.
 * Everything else keeps its old synchronous shape and reads from the aggregate tables.
 */
const JDM_DATABASE = {
  models: {},
  _meta: null,
  _byPrefix: {},        // model key -> { length: record count }; only the counts are known here
  _totalRecords: 0,
  _loaded: false,
  loadError: '',

  loadFastData: async function() {
    try {
      const res = await fetch('/api/db/meta');
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const m = await res.json();
      this._meta = m;
      this.models = m.models || {};
      this._byPrefix = {};
      Object.keys(m.counts || {}).forEach(k => { this._byPrefix[k] = { length: m.counts[k] }; });
      this._totalRecords = m.totalRecords || 0;
      this._loaded = true;
    } catch (e) {
      this.loadError = 'The factory records could not be reached (' + (e && e.message ? e.message : 'network') + '). Reload the page to try again.';
      console.error('BPZILLA: ' + this.loadError);
    }
  },

  // One question to the server. Resolves to the answer; rejects with a readable message.
  _seen: new Map(),
  rpc: function(fn, args) {
    // The answers never change while the page is open, so a repeated question is answered from memory.
    const key = fn + JSON.stringify(args || []);
    if (this._seen.has(key)) return this._seen.get(key);
    const p = this._rpc(fn, args).catch(e => { this._seen.delete(key); throw e; });
    this._seen.set(key, p);
    if (this._seen.size > 300) this._seen.delete(this._seen.keys().next().value);
    return p;
  },
  // At most two questions are in flight at once: the first one wakes the server's copy of the archive, and the
  // rest then find it ready instead of each waking a copy of their own.
  _active: 0,
  _queue: [],
  _rpc: function(fn, args) {
    return new Promise((resolve, reject) => {
      const run = () => {
        this._active++;
        this._send(fn, args).then(resolve, reject).finally(() => {
          this._active--;
          const next = this._queue.shift();
          if (next) next();
        });
      };
      if (this._active < 2) run(); else this._queue.push(run);
    });
  },
  _send: async function(fn, args) {
    const res = await fetch('/api/db', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fn: fn, args: args || [] })
    });
    let body = null;
    try { body = await res.json(); } catch (e) { /* not JSON */ }
    if (!res.ok) throw new Error((body && body.error) || ('HTTP ' + res.status));
    return body ? body.result : null;
  },

  isLegend: function(modelId) { return !!(this._meta && this._meta.legends && this._meta.legends[modelId]); },
  getModelStats: function(modelId) { return (this._meta && this._meta.stats[modelId]) || null; },
  getModelRecordCount: function(modelId) { return (this._meta && this._meta.recordCounts[modelId]) || 0; },
  getFilterValues: function(modelId) { return (this._meta && this._meta.filterValues[modelId]) || null; },
  getGradeColorMatrix: function(modelId) { return (this._meta && this._meta.matrix[modelId]) || null; },
  getOptionCatalog: function(modelId) { return (this._meta && this._meta.optionCatalog[modelId]) || []; },
  getAllColorsBreakdown: function() { return (this._meta && this._meta.allColors) || []; },

  findChassis: function(input) { return this.rpc('findChassis', [input]).then(r => r || []); },
  resolveChassis: function(input) { return this.rpc('resolveChassis', [input]); },
  getVirtualPage: function(params) {
    const p = params || {};
    // The default view of a model (page 1, no filters, chassis order) is a ready-made file, so the table paints at once.
    const plain = p.page === 1 && p.pageSize === 25 && p.sortField === 'chassis' && p.sortAsc === true && !p.search &&
      ['seriesFilter', 'gradeFilter', 'colorFilter', 'yearFilter', 'transmissionFilter'].every(k => (p[k] || 'ALL') === 'ALL');
    if (plain && this.models[p.modelId]) {
      return fetch('/api/db/first/' + encodeURIComponent(p.modelId)).then(r => r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status)))
        .then(b => b.result).catch(() => this.rpc('getVirtualPage', [params]));
    }
    return this.rpc('getVirtualPage', [params]);
  },
  countMatching: function(modelId, criteria) { return this.rpc('countMatching', [modelId, criteria]); }
};

if (typeof window !== 'undefined') window.JDM_DATABASE = JDM_DATABASE;
