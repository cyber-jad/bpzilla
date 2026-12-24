// build_r35_reference.js - fold r35_data.json (production totals, colour
// extremes, US MSRP history) into public/data/r35_reference.json.
// ADD-ONLY: reads existing data, never writes to any existing file.
//   node build_r35_reference.js
'use strict';
const fs = require('fs'), path = require('path');
const src = JSON.parse(fs.readFileSync(path.join(__dirname, 'r35_data.json'), 'utf8'));
const money = s => (s == null ? null : parseInt(String(s).replace(/[^0-9]/g, ''), 10));

const msrp = [];
for (const [trim, years] of Object.entries(src.usa_msrp_history.pricing_by_trim))
  for (const [my, v] of Object.entries(years))
    if (v) msrp.push({ trim, modelYear: my, usd: money(v) });

// cross-check the two views in the source against each other
const byMy = src.usa_msrp_history.pricing_by_model_year;
let mismatch = 0;
for (const [my, trims] of Object.entries(byMy))
  for (const [t, v] of Object.entries(trims))
    if (!msrp.find(r => r.trim === t && r.modelYear === my && r.usd === money(v))) mismatch++;

const out = {
  _source: 'r35_data.json (supplied by Jad, 2026-10-02); unverified against a second source',
  _note: 'Additive reference data. Does not replace any per-car record or paint name already in the archive.',
  production: {
    totalUnitsAllYears: src.production_statistics.total_units_produced,
    archiveCarsToMarch2016: 27323,
    variantsTracked: src.production_statistics.total_variants_tracked,
    factoryColours: src.production_statistics.total_factory_colours,
    chassisRangeRecords: src.production_statistics.total_chassis_range_records,
    specialModels: src.production_statistics.special_models_tracked,
    marketRegions: src.production_statistics.market_regions_tracked
  },
  colourExtremes: {
    rarest: src.key_highlights.rarest_colour,
    mostPopular: src.key_highlights.most_popular_colour
  },
  variantExtremes: { rarest: src.key_highlights.rarest_variant },
  regionalSubsets: [src.key_highlights.regional_subset_highlight],
  usMsrp: { currency: 'USD', basis: src.usa_msrp_history.notes, rows: msrp }
};
fs.writeFileSync(path.join(__dirname, 'public', 'data', 'r35_reference.json'), JSON.stringify(out, null, 1));
console.log('msrp rows', msrp.length, 'cross-view mismatches', mismatch);
