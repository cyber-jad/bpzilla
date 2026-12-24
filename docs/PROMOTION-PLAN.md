# GTR Registry promotion plan (2026-12-24)

## Audit
- Traffic (Cloudflare, 7 days to 12-23): ~320-420 uniques/day, ~260-540 page views/day. Top HTML path is "/" (2,160); /model/S15, BNR32, BCNR33 follow. Countries NL/RO/BE/SG/SE are mostly bots/scanners (/.env, /.git/config probes). Real human traffic is probably 100-200/day. Search Console not reachable from here: Jad to read clicks/queries.
- Content: 1.71M records, 56 model pages, 4 static GT-R production pages (R35 added today). All app pages share one H1 ("NISSAN FACTORY RECORDS"), only title/meta differ. Section pages (/stats, /decoder, /history) have templated descriptions.
- SEO health: canonical, sitemap, llms.txt fine; every AI search/user bot gets 200. robots.txt blocks training bots (GPTBot, ClaudeBot, CCBot etc.) - Jad's call per site.
- R35 VIN research: data stops March 2016 (27,323 of 37,495 cars). japancats ends at serial 80,018; Amayama has newer data but needs a person past a CAPTCHA (docs/BACKLOG.md). 2017+ needs paid Microcat or a 02/2019 FAST disc. NHTSA vPIC decodes VINs but gives no grade/colour. Reference data (paint codes, T-spec, 50th) in docs/wip/r35-2016plus-reference.json, not in the site.

## Done today (local, not deployed)
R35 production-numbers page; all four production pages linked from homepage footer; llms.txt and sitemap list R35; meta descriptions no longer cut mid-word.

## Priorities
1. Deploy the above (wrangler deploy from bpzilla), then submit the 4 URLs in Search Console.
2. Give each model page its own H1 and a short plain-HTML intro (production count, years, engine) so Google sees unique content. Then per-model-year pages for R32-R35 ("1999 R34 GT-R: how many built"), from fast_* date data.
3. Static "R35 VIN / frame number decoder" explainer (JN1 VIN vs R35-xxxxxx frame, what the plate tells you) using the decoder; link to /decoder.
4. Jad: run the Amayama R35 export (BACKLOG) so R35 covers 2016+; biggest hook for the R35 audience.
5. Cross-link: every page links to the matching JDM Hunter guide (tracked utm_source=gtr-registry); Hunter guides link back to the registry as a "check the factory record" step. Funnel: registry check -> "Free auction sheet translation" CTA on jdmhunter.net.
6. Registry submissions (owners add photos/history): needs a form, moderation, and an incentive (verified badge, free auction sheet translation). Design first, build later. Owner decision.
7. Partner beta: offer the decoder as an embeddable "factory record check" widget for partner sites (flags exist: WhatsApp/Turo off for partners). Hierarchy check vs docs/SEO-HIERARCHY.md before shipping.

## Community promotion (drafts only, nothing sent)
Useful-first posts, not links: r/Nissan, r/skylinegtr-style subs, r/JDM, GT-R Life, Skyline Owners forums, Facebook R32/R33/R34 groups. Each post = one real finding from the data (e.g. "R34 colour split: 26% QM1 White"), registry link only in a comment if the rules allow. Check each group's self-promo rule first; Jad posts or approves each one.

## Metrics (weekly)
Search Console clicks/impressions for the 4 production pages and /model/*; Cloudflare human uniques (exclude NL/RO/SG bots); referral clicks to jdmhunter.net (utm_source=gtr-registry); decoder lookups; auction-sheet-translation requests from registry traffic; indexed page count.
Targets 30 days: production pages indexed, 500+ search impressions/day, 50 tracked clicks/week to Hunter.
