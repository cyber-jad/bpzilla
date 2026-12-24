# R35 GT-R 2016-onward data: what exists, what doesn't, and what was built

*Research pass, 2026-09-07. Left in `docs/wip/`; nothing in `public/data/` was touched.*

## The task and the wall it hits

The goal was to extend R35 coverage past the current data, which ends in early
2016. The existing per-car data comes from the **japancats.ru** Nissan FAST
mirror, harvested by frame-serial search (`fast_r35_ext.json`, source field:
"japancats.ru frame search").

**That source cannot supply 2016+ cars.** It stops dead at serial **80,018 =
March 2016**. This was already established in `docs/fast-volumes.md` (a sweep to
serial 130,000 found nothing past 80,018) and was **re-verified live on
2026-09-07**:

| frame probed | result |
|---|---|
| R35-050202 (2013, known car) | HIT (74-byte reply) |
| R35-080018 (last real car, Mar 2016) | HIT |
| R35-080100 | miss (8-byte reply) |
| R35-085000 | miss |
| R35-090000 | miss |
| R35-100000 | miss |

This is a real catalogue-pressing cutoff, not a scraping gap: japancats' copy of
FAST was pressed around mid-2016 and simply contains no later car. Re-running the
frame sweep for hours would return zero new cars.

## Sources that could reach further, and why they were not used

- **Amayama** has a newer FAST copy (it lists `07.2016-` modifications) but is
  **CAPTCHA-gated**. Defeating a CAPTCHA on a commercial site was not done. As
  `docs/fast-volumes.md` already put it, "a sweep is a person's to run in their
  own browser." If you run the Amayama frame search yourself and save the export,
  `ingest_r35_amayama.js` will validate and ingest it.
- **A newer FAST pressing** is the clean route to real per-car 2016+ rows. Run it
  through `extract_vindat.js`, exactly like every existing `fast_*.json`.
- **NHTSA vPIC** (US govt VIN API) decodes a VIN you already have into
  make/model/year/engine/plant. It confirms the R35 = VR38DETT 3.8L but exposes
  no grade, colour or per-car enumeration, so it cannot rebuild this dataset.

## What was built instead: verified reference data (not per-car rows)

`docs/wip/r35-2016plus-reference.json` — model-year, grade, paint-code and
special-edition data for the 2016 facelift through end of production, compiled
from public sources and cross-checked. **It is reference data, not VINDAT
records; it must not be merged into the `fast_r35*.json` files.** Every entry
carries a `confidence` level and a `src` list.

### Highlights (all `high` confidence unless noted)

- **Power:** standard 570 PS / 565 hp / 467 lb-ft (2017-2025, redline 7,100);
  NISMO 600 PS / 592 hp / 481 lb-ft.
- **Paint codes (2016+), cross-confirmed by two sources:** QAB Pearl White,
  KAB Super Silver, GAG Jet Black Pearl, A54 Solid Red, KAD Gun Metallic,
  RAY Deep Blue Pearl, **RCB Bayside Blue** (R35 code — *not* the R34's TV2),
  **KCE Stealth Gray**, **JW0 Millennium Jade**.
- **Special editions:** 50th Anniversary (2020), T-spec (2021-2022,
  100-unit JDM run in 2022), NISMO Special Edition (Stealth Gray),
  T-spec Takumi (US final, Midnight Purple, Mori Green interior, <200),
  Skyline Edition (US final, Bayside Blue, Sora Blue interior, <200).
- **End of production:** last R35 built 2025-08-26 at Tochigi, a Premium T-spec
  in Midnight Purple; ~48,000 R35s over 18 years.

### The one number still to confirm

- ~~Midnight Purple paint code "DAP" needed confirming~~ — CONFIRMED 2026-09-07 (paintref, touchupdirect, ImportArchive). DAP is the R35 code; LX0 is the R34 Midnight Purple III code, not the same.
  (ImportArchive). Every other code above has two. Confirm before relying on it.
- 50th Anniversary and NISMO Special Edition **production totals** were not
  stated in the sources checked; left blank rather than guessed.

## Sources

- Wikipedia, *Nissan GT-R* (model-year timeline, production end, ~48,000 total)
- Nissan USA press releases (T-spec, 50th Anniversary pricing, final Takumi/Skyline editions)
- ImportArchive — nissan/gtr (paint colours by year, edition limits)
- 2009gtr.com and gtrusablog.com (paint-code cross-check)
- automobile-catalog.com, carfolio.com, KBB, PistonHeads (power/spec figures)

---

## Sourcing a newer FAST disc — researched 2026-09-08

**Verdict: the *JDM* disc route is a dead end for the 2016+ tail. The newest
Japan FAST disc is 05/2016 — the same era as the japancats cutoff we already
have.** Nissan stopped pressing JDM FAST discs and moved the current data
online (Microcat). Findings:

| Source | Data era / coverage | Access | Use to us |
|---|---|---|---|
| **FAST Japan (JDM) disc, 05/2016** | JDM, up to ~mid-2016 | ~$100 DVD (epcatalogs.com) | **Skip** — same cutoff as our japancats harvest; ~0 new cars |
| **FAST global disc, 02/2019 (v6.30)** | EXPORT only (EL/ER/GL/GR/USA/CA), 17-char VIN, to ~2018-19 | disc/ISO resellers | Extends **export** R35 (US/EU) via `extract_r35_export.js`, not the JDM frame path |
| **Nissan Microcat (online)** | **all markets incl. JDM, current to 2025** | subscription ~€260/yr | **The real source for the JDM 2016-2025 tail**; VIN/frame lookup with build specs |
| torrent / free-ISO sites (filecr, mhhauto, car-auto-repair) | various | free | **Not used — pirated proprietary software; copyright** |

**Why the JDM disc can't help:** confirmed across sources that 05/2016 is the
last Japan FAST disc pressing. Its build data ends the same place japancats
does, so buying it adds essentially nothing to `fast_r35_ext.json`.

**The live source that *does* have it: Nissan Microcat online** (~€260/year).
It covers JDM to 2025 and does VIN/frame lookup with build specs. It is the
legitimate paid equivalent of the Amayama/japancats mirrors, just current.
Whether its lookup can be harvested cleanly (vs. manual, CAPTCHA-gated) can only
be judged from inside an account.

**Copyright note:** the resellers and the free-ISO sites distribute Nissan's
proprietary EPC; a Microcat *subscription* is the cleanest legitimate access.
This project already extracts FAST data, so the choice is the owner's — but the
disc-shop and torrent copies were not downloaded here.

### Recommended next step
1. **For the JDM tail (T-spec, 50th, NISMO SE, Takumi, Skyline, final 2025):**
   a **Nissan Microcat subscription** is the only current, legitimate source.
   With an account, re-assess whether its frame/VIN lookup is harvestable.
2. **For export-market R35 (US/EU) to ~2019:** a **02/2019 global FAST disc**
   feeds the existing `extract_r35_export.js` path.
3. The **05/2016 JDM disc is not worth buying** — no new data over what we hold.
