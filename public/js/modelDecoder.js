/**
 * BPZILLA - FACTORY MODEL-CODE DECODER (browser side)
 * The decoding runs on the server, which holds the records it learns from (src/impl/modelDecoder.js).
 * Lists that never change per request come down with /api/db/meta; the rest are questions to the server
 * and return promises.
 */
const MODEL_DECODER = {
  get LAYOUTS() { const m = window.JDM_DATABASE._meta; return (m && m.layouts) || {}; },
  generations: function() { const m = window.JDM_DATABASE._meta; return (m && m.generations) || []; },
  keyTable: function(gen) { const m = window.JDM_DATABASE._meta; return (m && m.keyTables && m.keyTables[gen]) || null; },
  buildIndex: function() { const m = window.JDM_DATABASE._meta; return m ? { codeInfo: { size: m.codeCount || 0 } } : null; },

  explainBuild: function(record) { return window.JDM_DATABASE.rpc('explainBuild', [record]); },
  topCodesFor: function(modelId, n) { return window.JDM_DATABASE.rpc('topCodesFor', [modelId, n]); },
  decode: function(code) { return window.JDM_DATABASE.rpc('decode', [code]); },
  profile: function(code) { return window.JDM_DATABASE.rpc('profile', [code]); },
  siblings: function(code, n) { return window.JDM_DATABASE.rpc('siblings', [code, n]); }
};

if (typeof window !== 'undefined') window.MODEL_DECODER = MODEL_DECODER;
