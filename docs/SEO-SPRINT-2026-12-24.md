# GTR Registry SEO sprint (2026-12-24) — deployed

## Live now (git push to master auto-deploys; checked live, all 200)
- Every /model/<id> page: its own H1, 80-word plain-HTML intro (count, years, engine, peak year, top colour and grade), FAQPage + BreadcrumbList + Dataset schema, links to same-generation models, GT-R production/year pages, decoder, and a tracked JDM Hunter link (utm_source=gtr-registry). Header wordmark steps down from H1 to a div on these pages. 47 models.
- /stats /decoder /history /tools /legends: own H1 + intro.
- 26 per-year GT-R pages (e.g. /r34-gt-r-1999-production): count, share, month table, top colours/grades, FAQ + breadcrumb schema, prev/next years. Built by `node build_year_data.mjs && node build_seo_pages.js && node build_gtr_pages.js`.
- /gt-r-vin-decoder: R32/R33/R34 frame numbers and R35 17-character VIN explainer, FAQ schema.
- Production pages now list every year and carry breadcrumb schema. Sitemap 84 URLs; llms.txt lists the new pages. Bots (OpenAI, Claude, Perplexity, Google, Bing, Apple, DuckDuckGo): 200.
- Hierarchy: the registry is Hunter's own property, not a dealer child. Every page links to Hunter with a tracked link; Hunter stays primary.

## Keyword map
| Page | Target query |
|---|---|
| /gt-r-vin-decoder | gt-r vin decoder, r34 chassis number decoder, r35 vin decode |
| /r3x-gt-r-production-numbers | how many r34 gt-r were built (r32/r33/r35 too) |
| /r3x-gt-r-YYYY-production | 1999 r34 gt-r production, 2001 r34 production numbers |
| /model/BNR34 etc. | bnr34 factory records, r34 gt-r colours/grades |
| /decoder | nissan build plate decoder |

## Baseline (no Search Console access from this box)
Cloudflare 7 days to 12-23: 320-420 uniques/day (most bots), real people maybe 100-200/day. Indexed pages, impressions, rankings: unknown until Jad reads Search Console.
Targets, 30 days: new pages indexed, 500+ impressions/day, 50 tracked clicks/week to Hunter.

## Jad steps
1. Search Console, property gtr-registry.org: Sitemaps > submit sitemap.xml (84 URLs). URL Inspection > Request indexing for /gt-r-vin-decoder, /r34-gt-r-production-numbers, /r35-gt-r-production-numbers, /r34-gt-r-1999-production.
2. Send me a Performance export (Queries and Pages, last 28 days, CSV) and the Pages > Indexed count; I set the baseline and weekly report from it. Or give a read-only Search Console service account (file in ~/.config, 600) and I pull it myself.
3. Core Web Vitals: Search Console > Experience shows the real numbers (I cannot measure real-user data here).
4. Community posts below: you post, or approve; check each group's self-promo rule first.

## Community drafts (not sent; a finding first, link only in a comment if the rules allow)
- r/skylinegtr / R34 groups: "Went through 11,474 factory R34 GT-R records. 26% are QM1 White, 24.8% Bayside Blue, 11.9% Black Pearl. V-Spec is 36.7%. Busiest build year was 1999 (5,163 cars). Happy to look up a chassis number's factory colour and grade if you post it." Comment link: /r34-gt-r-production-numbers
- R32 groups: "R32 GT-R factory records by year: 1990 was the peak at 9,232 builds, 1994 had 8,301. Anyone know why 1992-93 dipped?" Link in comment: /r32-gt-r-production-numbers
- Buyers forum: "How to read a GT-R number: R32-R34 use a frame number like BNR34-xxxxxx; R35s sold in the US use a 17-character VIN where the 10th character is the model year." Comment: /gt-r-vin-decoder
