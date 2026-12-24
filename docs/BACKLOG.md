# Backlog

## R35 post-March-2016 cars (needs Jad, in his own browser)
Added 2026-10-02. Waiting on Jad; he will do it when he has time.

- **Why:** our R35 data stops at March 2016 (27,323 cars). Total production is 37,495, so roughly 10,000 later cars are missing. japancats stops at serial 80,018; Amayama has a newer copy but is CAPTCHA-gated, so only a person can run it.
- **Jad's step:** run the Amayama frame search for R35 in a normal browser and save the export (same hit shape: fr, grade, made, trim, color).
- **Our step:** `node ingest_r35_amayama.js <export.json>` to check it, then `--write`. Output goes to a separate labelled file; fast_r35.json is not touched.
- **Background:** docs/wip/r35-2016plus-findings.md.

## R35 MSRP on the site
Optional: show the US new price per model year on R35 pages, from public/data/r35_reference.json.

## R35 post-2016 data sources (decision for Jad)
From docs/wip/r35-2016plus-findings.md.
- 2017-2025 JDM cars (T-spec, 50th Anniversary, NISMO SE, Takumi, Skyline): needs a paid Nissan Microcat subscription.
- US/EU cars to about 2019: a 02/2019 global FAST disc would feed `extract_r35_export.js`.
- Do not buy the 05/2016 JDM disc; nothing new over what we hold.

## Chassis held back from the site (decision for Jad)
From docs/fast-volumes.md. 26 chassis (641,073 records) are decoded but not served, including R30, S110, M35, Z31, S12. Serving one takes two edits in `database.js` (the prefix and a `models{}` entry).

## R35 decoding gaps
- R35 option codes are not decoded yet.
- Check volume 215's front-page legend (render with `fast_image.js`) against the grade list. The JDM-only grades (SpecV, Club Track, GT-R50) are the real test.

## Catalogue research
`catalogue-research/` holds 10 downloaded brochures/catalogues, none used yet. 25 others were blocked (anti-bot, login or donation walls).
