# Browse Cars fill-in: batch 3 review (Toyota, Honda, Nissan, Mazda, Hyundai, Kia, Renault)

Drafted 16 Dec 2026 (UK time). Read-only: nothing was changed in the app, no PRs and no Lovable calls.
12 pages written to this folder. Every file is valid JSON, keeps the exact live make, model and generation, and passes the fault-library length checks (title 3-80, description 40-700, https source, editorial, last_checked). Every cited URL is a page saved in ../sources/ that loaded on 16 Dec 2026.

| Page | Faults | Notes |
|---|---|---|
| Honda Civic Mk10 | 5 | year_end corrected (see below). Wet belt left out (sources conflict) |
| Honda Civic Type R FN2 | 5 | |
| Hyundai Tucson TL | 4 | 1.6 GDi bhp left null |
| Kia Sportage QL | 4 | |
| Mazda MX-5 ND | 5 | |
| Nissan Juke F15 | 4 | 3 faults reused from batch 2 |
| Nissan Qashqai J11 | 5 (existing) | car_info only; the 5 live batch 1 faults are copied unchanged |
| Renault Clio Mk4 | 4 | 3 reused from batch 2. What Car timing chain left out |
| Renault Clio RS 197/200 (Mk3) | 5 | bhp corrected (see below) |
| Toyota Corolla E210 | 3 | thin: mostly recalls |
| Toyota Land Cruiser J80 | 2 | THIN: only 2 faults, both from Octane |
| Toyota Yaris XP130 | 3 | reused from batch 2 |

## Corrections to live specs (sourced values used in car_info)
- **Honda Civic Mk10:** year_end changed from 2021 to **2022**. Auto Express's used guide covers "the Civic Mk10 that was on sale between 2017 and 2022", and What Car?'s reliability page is titled "2017-2022".
- **Toyota Land Cruiser J80:** years changed from 1990-1997 to **1989-1998**. Octane says "The J80 was launched in 1989" and "superseded in most markets by the J100 in 1998".
- **Renault Clio RS 197/200 (Mk3):** bhp changed. The live seed has 197 for the 197 and 200 for the 200. evo gives the 197 **194bhp** and the 200 **197bhp**; Autocar also gives the 197 194bhp. PistonHeads says "197hp", which is the badge figure. Engine names kept as on the live page.

## Engine notes
- **Missing bhp left as null:** Tucson 1.6 GDi (no bhp found in the sources); Clio Mk4 1.2 16v, 1.2 TCe 120, 1.5 dCi 90 and 1.5 dCi 110 (Parkers only gives "hp", not bhp); Land Cruiser J80 4.2 1HD-T and 4.5 1FZ-FE (Octane gives no bhp for them). These will show "? bhp".
- **Gearbox left null** unless a source tied a gearbox to that engine.
- **Added engines seen in sources:** Civic Type R (315bhp) on the Civic Mk10 page, Tucson 2.0 CRDi, Sportage 1.6 CRDi (from 2018), Qashqai 1.6 DIG-T / 1.7 dCi, Corolla 1.2 Turbo (dropped Dec 2019), Yaris 1.4 diesel, Land Cruiser 4.0 3F-E (156bhp). Remove any you don't want.
- **Yaris bhp:** Autocar's figures are used (68 / 98 / 98 / 89bhp). Parkers gives 72 and 111 "hp" for the 1.0 and 1.5, but those look like later or different outputs, so they're not used.
- **Qashqai 1.5 dCi:** 109bhp from Autocar. Parkers says it launched as 110hp and became 115hp in 2018.

## Thin or flagged pages
- **Land Cruiser J80 (thin):** only 2 faults, chassis/underbody rust and missed servicing, both from Octane's buying guide. Octane gives no bhp for the two engines already on the page. The seed engine list is kept, with bhp null, plus the 3F-E.
- **Corolla E210:** 3 faults. Auto Express says there are "no fault patterns yet established", so two of the three are recalls. The third is What Car?'s 12-volt battery, bodywork and infotainment note.
- **Qashqai J11:** car_info only. The 5 live batch 1 faults are copied into the file unchanged, with their original last_checked of 2026-11-22, so nobody mistakes them for new research. The later SQL should update car_info only and leave car_faults alone for this page.
- **Civic Mk10 wet belt:** left out as decided. What Car? says the 1.0 has a wet belt; Auto Express says all engines are chain-driven.
- **Clio Mk4:** the What Car timing-chain claim is left out as decided.

## Costs
- No cost pairs in batch 3. Single-figure costs are mentioned in descriptions only, attributed to the source: FN2 timing chain about £600 (Fast Car), Juke air-con pipe over £500 (Auto Express), Clio coil about £40 plus fitting (Auto Express), Clio RS rack £400-500 and steering motor close to £1,000 (evo), Corolla bills no more than £200 (What Car?).

## Sources that failed
- Honest John /carbycar/ pages now redirect to "Drive" reviews of current models, so they weren't used.
- Two guessed Parkers Tucson 2015 engine URLs failed to load. The Tucson engines come from Auto Express instead.
