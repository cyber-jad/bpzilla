// Writes public/r32|r33|r34-gt-r-production-numbers.html from public/data/colorBreakdown.json and models.json,
// then adds them to sitemap.xml and llms.txt (idempotent). Run: node build_gtr_pages.js
const fs = require('fs');
const bd = JSON.parse(fs.readFileSync('public/data/colorBreakdown.json', 'utf8')).models;
const mm = JSON.parse(fs.readFileSync('public/data/models.json', 'utf8')).models;
const HOST = 'https://gtr-registry.org';
const yb = JSON.parse(fs.readFileSync('public/data/yearBreakdown.json', 'utf8')).models;
const CARS = [
  { key: 'R35', gen: 'R35', short: 'R35 GT-R', name: 'Nissan GT-R (R35)', hunter: '' },
  { key: 'BNR32', gen: 'R32', short: 'R32 GT-R', name: 'Nissan Skyline GT-R (BNR32)', hunter: 'nissan-skyline-gt-r-r32-import-guide' },
  { key: 'BCNR33', gen: 'R33', short: 'R33 GT-R', name: 'Nissan Skyline GT-R (BCNR33)', hunter: 'nissan-skyline-gt-r-r33-import-guide' },
  { key: 'BNR34', gen: 'R34', short: 'R34 GT-R', name: 'Nissan Skyline GT-R (BNR34)', hunter: 'nissan-skyline-gt-r-r34-import-guide' }
];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const n = (x) => Number(x).toLocaleString('en-US');
const slug = (c) => `${c.gen.toLowerCase()}-gt-r-production-numbers`;
const urls = [];
for (const c of CARS) {
  const b = bd[c.key], m = mm[c.key], g = b.grades, col = b.colors;
  const top = g[0], rare = g[g.length - 1];
  const title = `How many ${c.short}s were built? Grades and colours | GTR Registry`;
  const answer = `The archive holds ${n(b.totalCount)} factory records for the ${c.short} (${m.years}). The most common grade is ${top.grade} with ${n(top.count)} cars (${top.percent}%), and the most common colour is ${col[0].name} (${col[0].code}) with ${n(col[0].count)} cars (${col[0].percent}%).`;
  const faq = [
    [`How many ${c.short}s were built?`, `GTR Registry holds ${n(b.totalCount)} factory records for the ${c.name}, built ${m.years}. Counts come from Nissan's FAST microfiche records, so they can differ slightly from published production totals.`],
    [`What is the rarest ${c.short} grade?`, `Of the five largest grades in the archive, ${rare.grade} is the smallest with ${n(rare.count)} records (${rare.percent}%). ${g.map((x) => `${x.grade}: ${n(x.count)}`).join('; ')}.`],
    [`What is the most common ${c.short} colour?`, `${col[0].name} (${col[0].code}) with ${n(col[0].count)} cars (${col[0].percent}%), followed by ${col.slice(1, 3).map((x) => `${x.name} (${x.code}), ${n(x.count)}`).join(' and ')}.`]
  ];
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    { '@type': 'BreadcrumbList', itemListElement: [['GTR Registry', `${HOST}/`], [`${c.short} production numbers`, `${HOST}/${slug(c)}`]].map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) },
    { '@type': 'WebPage', name: title, url: `${HOST}/${slug(c)}`, isPartOf: { '@type': 'WebSite', name: 'GTR Registry', url: HOST } }
  ] };
  const rows = (arr, a, b2) => arr.map((x) => `<tr><td>${esc(x[a])}</td><td>${n(x.count)}</td><td>${x.percent}%</td></tr>`).join('');
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(answer.slice(0, 155).replace(/\s+\S*$/, '').replace(/[,;(]$/, '') + '…')}">
  <link rel="canonical" href="${HOST}/${slug(c)}">
  <link rel="icon" href="/favicon.ico" sizes="any">
  <link rel="stylesheet" href="/css/style.css">
  <style>main{max-width:720px;margin:0 auto;padding:48px 20px;line-height:1.6}table{border-collapse:collapse;width:100%;margin:12px 0 28px}td,th{padding:8px 10px;border-bottom:1px solid rgba(127,127,127,.3);text-align:left}h1,h2{font-family:var(--font-display)}</style>
  <script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body>
<main>
  <p><a href="/">GTR Registry</a> / <a href="/model/${c.key}">${esc(c.name)}</a></p>
  <h1>How many ${esc(c.short)}s were built?</h1>
  <p>${esc(answer)}</p>
  <h2>${esc(c.short)} grades</h2>
  <table><tr><th>Grade</th><th>Records</th><th>Share</th></tr>${rows(g, 'grade')}</table>
  <h2>Most common ${esc(c.short)} colours</h2>
  <table><tr><th>Colour</th><th>Records</th><th>Share</th></tr>${col.map((x) => `<tr><td>${esc(x.name)} (${esc(x.code)})</td><td>${n(x.count)}</td><td>${x.percent}%</td></tr>`).join('')}</table>
  <h2>${esc(c.short)} production by year</h2>
  <table><tr><th>Build year</th><th>Records</th></tr>${yb[c.key].years.filter((y) => y.count >= 20).map((y) => `<tr><td><a href="/${c.gen.toLowerCase()}-gt-r-${y.year}-production">${y.year} ${esc(c.short)}</a></td><td>${n(y.count)}</td></tr>`).join('')}</table>
  <p>Source: Nissan FAST microfiche factory records. These are records of cars as the factory built them, not later history.${c.key === 'R35' ? ' The R35 records stop at March 2016; later cars (T-spec, 50th Anniversary and others) are not in the archive yet.' : ''} Look up an individual chassis number on the <a href="/model/${c.key}">${esc(c.name)} page</a>.</p>
  <p>Thinking of buying one? See <a href="https://jdmhunter.net/${c.hunter}?utm_source=gtr-registry&amp;utm_medium=page&amp;utm_campaign=production-numbers">${c.hunter ? `JDM Hunter's ${esc(c.short)} import guide` : 'JDM Hunter'}</a>.</p>
  <p>Reading a chassis number? See the <a href="/gt-r-vin-decoder">GT-R VIN and frame number decoder</a>.</p>
  <p>${CARS.filter((o) => o !== c).map((o) => `<a href="/${slug(o)}">${esc(o.short)} production numbers</a>`).join(' · ')}</p>
</main>
</body>
</html>
`;
  fs.writeFileSync(`public/${slug(c)}.html`, html);
  urls.push([c, slug(c)]);
}
let sm = fs.readFileSync('public/sitemap.xml', 'utf8');
for (const [, s] of urls) if (!sm.includes(`/${s}<`)) sm = sm.replace('</urlset>', `  <url>\n    <loc>${HOST}/${s}</loc>\n  </url>\n</urlset>`);
fs.writeFileSync('public/sitemap.xml', sm);
let ll = fs.readFileSync('public/llms.txt', 'utf8');
if (!ll.includes('r35-gt-r-production-numbers')) ll = ll.replace(/## GT-R production numbers\n(- .*\n)+\n/, '').replace('## Models', `## GT-R production numbers\n${urls.map(([c, s]) => `- [How many ${c.short}s were built?](${HOST}/${s}): grade and colour counts from ${n(bd[c.key].totalCount)} factory records.`).join('\n')}\n\n## Models`);
fs.writeFileSync('public/llms.txt', ll);
console.log('wrote', urls.map((u) => u[1]).join(', '));
