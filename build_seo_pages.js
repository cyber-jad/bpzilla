// Writes the per-year GT-R pages and the GT-R VIN / frame-number explainer into public/, then adds them to sitemap.xml
// and llms.txt (idempotent). Needs public/data/yearBreakdown.json (node build_year_data.mjs) first.
// Run: node build_seo_pages.js
const fs = require('fs');
const HOST = 'https://gtr-registry.org';
const yb = JSON.parse(fs.readFileSync('public/data/yearBreakdown.json', 'utf8')).models;
const mm = JSON.parse(fs.readFileSync('public/data/models.json', 'utf8')).models;
const CARS = [
  { key: 'R35', gen: 'R35', short: 'R35 GT-R', hunter: '' },
  { key: 'BNR32', gen: 'R32', short: 'R32 GT-R', hunter: 'nissan-skyline-gt-r-r32-import-guide' },
  { key: 'BCNR33', gen: 'R33', short: 'R33 GT-R', hunter: 'nissan-skyline-gt-r-r33-import-guide' },
  { key: 'BNR34', gen: 'R34', short: 'R34 GT-R', hunter: 'nissan-skyline-gt-r-r34-import-guide' }
];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const n = (x) => Number(x).toLocaleString('en-US');
const pct = (a, b) => ((a / b) * 100).toFixed(1);
const prodSlug = (c) => `${c.gen.toLowerCase()}-gt-r-production-numbers`;
const yearSlug = (c, y) => `${c.gen.toLowerCase()}-gt-r-${y}-production`;
const hunterUrl = (c, campaign) => `https://jdmhunter.net/${c.hunter}?utm_source=gtr-registry&amp;utm_medium=page&amp;utm_campaign=${campaign}`;
const STYLE = '<style>main{max-width:720px;margin:0 auto;padding:48px 20px;line-height:1.6}table{border-collapse:collapse;width:100%;margin:12px 0 28px}td,th{padding:8px 10px;border-bottom:1px solid rgba(127,127,127,.3);text-align:left}h1,h2{font-family:var(--font-display)}</style>';
const meta = (s) => { s = s.length <= 155 ? s : s.slice(0, 154).replace(/\s+\S*$/, '').replace(/[,;(:.]$/, '') + '…'; return s; };
function page({ path, title, desc, bodyHtml, faq, crumbs }) {
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'BreadcrumbList', itemListElement: crumbs.map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, item: url })) },
    ...(faq ? [{ '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }] : []),
    { '@type': 'WebPage', name: title, url: `${HOST}/${path}`, isPartOf: { '@type': 'WebSite', name: 'GTR Registry', url: HOST } }
  ] };
  fs.writeFileSync(`public/${path}.html`, `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(meta(desc))}">
  <link rel="canonical" href="${HOST}/${path}">
  <link rel="icon" href="/favicon.ico" sizes="any">
  <link rel="stylesheet" href="/css/style.css">
  ${STYLE}
  <script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body>
<main>
${bodyHtml}
</main>
</body>
</html>
`);
}
const added = [];
// ---- per-year pages --------------------------------------------------------
for (const c of CARS) {
  const e = yb[c.key], m = mm[c.key];
  const years = e.years.filter((y) => y.count >= 20).map((y) => y.year);
  const peak = e.years.reduce((a, b) => (b.count > a.count ? b : a));
  for (const y of years) {
    const d = e.detail[y], cnt = d.n;
    const mo = Object.entries(d.months).sort((a, b) => a[0].localeCompare(b[0]));
    const topMonth = mo.slice().sort((a, b) => b[1] - a[1])[0];
    const col = d.colors, gr = d.grades;
    const idx = years.indexOf(y), prev = years[idx - 1], next = years[idx + 1];
    const first = mo[0] ? MONTHS[+mo[0][0] - 1] : '', last = mo.length ? MONTHS[+mo[mo.length - 1][0] - 1] : '';
    const share = pct(cnt, e.total);
    const rank = e.years.slice().sort((a, b) => b.count - a.count).findIndex((x) => x.year === y) + 1;
    const colorTxt = col.length ? `The most common factory colour was ${col[0].name} (${col[0].code}) with ${n(col[0].count)} cars (${pct(col[0].count, cnt)}%).` : '';
    const gradeTxt = gr.length ? ` The most common grade was ${gr[0].grade} with ${n(gr[0].count)} cars (${pct(gr[0].count, cnt)}%).` : '';
    const answer = `The archive holds ${n(cnt)} factory records for ${c.short}s built in ${y}, ${share}% of all ${n(e.total)} ${c.short} records (${m.years}). ${colorTxt}${gradeTxt}`.trim();
    const title = `${y} ${c.short}: how many were built? Production, colours, grades | GTR Registry`;
    const faq = [
      [`How many ${y} ${c.short}s were built?`, `GTR Registry holds ${n(cnt)} factory records for ${c.short}s with a ${y} build date (${share}% of the ${n(e.total)} on record for the model). ${y} ranks number ${rank} of ${e.years.length} build years by volume; the busiest year was ${peak.year} with ${n(peak.count)}. Counts come from Nissan's FAST microfiche records and can differ slightly from published totals.`],
      ...(topMonth ? [[`Which month were most ${y} ${c.short}s built?`, `${MONTHS[+topMonth[0] - 1]} ${y}, with ${n(topMonth[1])} records. Records in ${y} run from ${first} to ${last}.`]] : []),
      ...(col.length ? [[`What colours did the ${y} ${c.short} come in?`, `${col.map((x) => `${x.name} (${x.code}): ${n(x.count)}`).join('; ')}. These are the five most common factory colours for ${y}.`]] : [])
    ];
    const rows = (arr, f) => arr.map(f).join('');
    const body = `  <p><a href="/">GTR Registry</a> / <a href="/model/${c.key}">${esc(m.name)}</a> / <a href="/${prodSlug(c)}">${esc(c.short)} production numbers</a></p>
  <h1>${y} ${esc(c.short)} production: how many were built?</h1>
  <p>${esc(answer)}</p>
  <p>These are factory build dates, not registration or model-year labels. A car built late in one year is often sold as the next year's model.${y === '1998' && c.key === 'BNR34' ? ' The R34 GT-R went on sale in January 1999; 1998 records are early builds before the launch.' : ''}</p>
  ${mo.length ? `<h2>${y} ${esc(c.short)} builds by month</h2>
  <table><tr><th>Month</th><th>Records</th></tr>${rows(mo, ([k, v]) => `<tr><td>${MONTHS[+k - 1]} ${y}</td><td>${n(v)}</td></tr>`)}</table>` : ''}
  ${col.length ? `<h2>Most common ${y} ${esc(c.short)} colours</h2>
  <table><tr><th>Colour</th><th>Records</th><th>Share of ${y}</th></tr>${rows(col, (x) => `<tr><td>${esc(x.name)} (${esc(x.code)})</td><td>${n(x.count)}</td><td>${pct(x.count, cnt)}%</td></tr>`)}</table>` : ''}
  ${gr.length ? `<h2>Most common ${y} ${esc(c.short)} grades</h2>
  <table><tr><th>Grade</th><th>Records</th><th>Share of ${y}</th></tr>${rows(gr, (x) => `<tr><td>${esc(x.grade)}</td><td>${n(x.count)}</td><td>${pct(x.count, cnt)}%</td></tr>`)}</table>` : ''}
  <h2>Other ${esc(c.short)} build years</h2>
  <p>${years.map((o) => o === y ? `<strong>${o}</strong>` : `<a href="/${yearSlug(c, o)}">${o}</a>`).join(' · ')}</p>
  <p>Source: Nissan FAST microfiche factory records, what the factory built, not later history. Full ${esc(c.short)} figures: <a href="/${prodSlug(c)}">${esc(c.short)} production numbers</a>. Look up a single chassis number on the <a href="/model/${c.key}">${esc(m.name)} page</a> or with the <a href="/decoder">build plate decoder</a>.</p>
  <p>Thinking of buying one? See <a href="${hunterUrl(c, 'year-pages')}">${c.hunter ? `JDM Hunter's ${esc(c.short)} import guide` : 'JDM Hunter'}</a>.</p>`;
    page({ path: yearSlug(c, y), title, desc: answer, bodyHtml: body, faq, crumbs: [['GTR Registry', `${HOST}/`], [`${c.short} production numbers`, `${HOST}/${prodSlug(c)}`], [`${y} ${c.short}`, `${HOST}/${yearSlug(c, y)}`]] });
    added.push([yearSlug(c, y), `${y} ${c.short}: ${n(cnt)} factory records by month, colour and grade.`]);
  }
}
// ---- VIN / frame number explainer -------------------------------------------
{
  const total = (k) => n(yb[k].total);
  const faq = [
    ['How do I decode a GT-R VIN or frame number?', `An R32, R33 or R34 Skyline GT-R carries a chassis (frame) number made of the model code and a serial, for example BNR34-xxxxxx, stamped on the identification plate in the engine bay. An R35 sold in the US or Europe has a 17-character VIN starting JN1; a Japanese-market R35 uses a frame number of the form R35-xxxxxx. The registry matches a chassis number to its factory record: build date, grade, paint code and options.`],
    ['What does the 10th character of a GT-R VIN mean?', 'In a 17-character VIN the 10th character is the model year: 9 = 2009, A = 2010, B = 2011, C = 2012, D = 2013, E = 2014, F = 2015, G = 2016, H = 2017. Position 11 is the assembly plant, positions 12 to 17 are the serial number, and position 9 is the check digit used on North American cars.'],
    ['Can I see my GT-R\'s factory paint colour and grade from its number?', `Yes, if the car is in the archive. GTR Registry holds ${total('BNR32')} R32, ${total('BCNR33')} R33, ${total('BNR34')} R34 and ${total('R35')} R35 GT-R factory records. R35 records stop in March 2016. Later R35s are not yet in the archive.`]
  ];
  const body = `  <p><a href="/">GTR Registry</a> / GT-R VIN and frame number decoder</p>
  <h1>GT-R VIN and frame number decoder: R32, R33, R34 and R35</h1>
  <p>Every GT-R has a number that ties it to a factory record. What the number looks like depends on the generation and on the market the car was sold in. This page explains each format and where to look the car up.</p>
  <h2>R32, R33 and R34 Skyline GT-R: the chassis (frame) number</h2>
  <p>Japanese-market Skylines are identified by a chassis number: the model code followed by a six-digit serial, for example <code>BNR32-xxxxxx</code>, <code>BCNR33-xxxxxx</code> or <code>BNR34-xxxxxx</code>. It is stamped on the identification plate in the engine bay and on the chassis, and it is printed on the export certificate and on Japanese auction sheets. These cars have no 17-character VIN until they are imported and registered in the US. The model code tells you the generation and drivetrain; the serial is the order the car was built in.</p>
  <h2>R35 GT-R: VIN or frame number</h2>
  <p>R35s sold in the US, Canada and Europe have a standard 17-character VIN that starts <code>JN1</code> (Nissan, Japan). Japanese-market R35s use a frame number of the form <code>R35-xxxxxx</code>. In a 17-character VIN, position 9 is the check digit used on North American cars, position 10 the model year (9 = 2009, A = 2010, B = 2011, C = 2012, D = 2013, E = 2014, F = 2015, G = 2016, H = 2017), position 11 the assembly plant and positions 12 to 17 the serial number.</p>
  <h2>What the factory record adds</h2>
  <p>A VIN decoder from a government database tells you the model and engine. The Nissan factory record tells you more: build date, grade (V-Spec, Nür, M-Spec, Premium Edition and others), the factory paint code and colour name, and the options fitted. GTR Registry holds ${total('BNR32')} R32, ${total('BCNR33')} R33, ${total('BNR34')} R34 and ${total('R35')} R35 GT-R factory records from the Nissan FAST microfiche. R35 records stop in March 2016.</p>
  <p><a href="/decoder">Open the factory build plate decoder</a>, or go straight to a model page to search a chassis number: <a href="/model/BNR32">R32</a> · <a href="/model/BCNR33">R33</a> · <a href="/model/BNR34">R34</a> · <a href="/model/R35">R35</a>.</p>
  <h2>How many were built, by year</h2>
  <p>${CARS.map((c) => `<a href="/${prodSlug(c)}">${esc(c.short)} production numbers</a>`).join(' · ')}</p>
  <p>Checking a car before you buy it? JDM Hunter's <a href="https://jdmhunter.net/nissan-skyline-gt-r-r34-import-guide?utm_source=gtr-registry&amp;utm_medium=page&amp;utm_campaign=vin-decoder">GT-R import guides</a> cover paperwork, auction sheets and costs.</p>`;
  page({ path: 'gt-r-vin-decoder', title: 'GT-R VIN and frame number decoder: R32, R33, R34, R35 | GTR Registry', desc: 'How to read a GT-R VIN or chassis number: R32, R33, R34 frame numbers and the R35 17-character VIN, plus where to find its factory grade and paint code.', bodyHtml: body, faq, crumbs: [['GTR Registry', `${HOST}/`], ['GT-R VIN and frame number decoder', `${HOST}/gt-r-vin-decoder`]] });
  added.push(['gt-r-vin-decoder', 'How to read a GT-R VIN or frame number, and look up the factory record.']);
}
let sm = fs.readFileSync('public/sitemap.xml', 'utf8');
for (const [s] of added) if (!sm.includes(`/${s}<`)) sm = sm.replace('</urlset>', `  <url>\n    <loc>${HOST}/${s}</loc>\n  </url>\n</urlset>`);
fs.writeFileSync('public/sitemap.xml', sm);
let ll = fs.readFileSync('public/llms.txt', 'utf8');
ll = ll.replace(/## GT-R by build year and VIN\n(- .*\n)+\n/, '');
ll = ll.replace('## Models', `## GT-R by build year and VIN\n${added.map(([s, d]) => `- [${d.split(':')[0]}](${HOST}/${s}): ${d.includes(':') ? d.split(': ')[1] : d}`).join('\n')}\n\n## Models`);
fs.writeFileSync('public/llms.txt', ll);
console.log('wrote', added.length, 'pages');
