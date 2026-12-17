# Browse Cars fill-in: batch 1 review (Ford, Vauxhall, Volkswagen, Skoda)

Drafted 16 Dec 2026. Read-only research: nothing was written to the app, no Lovable calls, no PRs.
13 pages, one JSON each. Validation: `node /workspace/car-faults/browse-fill/validate.mjs`. Sources saved in `../sources/` (URL on the first line).

| Page | Faults | Notes |
|---|---|---|
| Ford Fiesta Mk7 | 0 | car_info only; existing batch 1 faults untouched |
| Ford Fiesta ST Mk7 (ST180) | 4 | |
| Ford Focus Mk3 | 0 | car_info only |
| Ford Focus ST Mk3 (ST250) | 4 | |
| Ford Transit Custom Mk1 | 5 | bhp missing (see below) |
| Vauxhall Astra K | 5 | reused from batch 2 (Mk7 = Astra K) |
| Vauxhall Astra VXR Mk5 (H) | 5 | |
| Vauxhall Corsa E | 5 | |
| VW Golf Mk7 | 0 | car_info only |
| VW Golf GTI Mk7 | 5 | |
| VW Polo Mk5 (6R) | 4 | reused from batch 2 |
| VW E-Golf (All years) | 1 | thin (see below) |
| Skoda Octavia Mk3 | 4 | |

## Flags

- **Transit Custom: no bhp.** RAC Drive gives power in PS only (2.2 TDCi 100/125/155PS, 2.0 EcoBlue 105/130/170PS). Per the decision, `power_bhp` is null, so the page will show "? bhp" for these engines. The PHEV gearbox is also null.
- **Transit Custom start year:** RAC's 2013-2018 review says "Launched in 2013", while RAC's 2018-2023 review says the Custom name was created in 2012. I kept the page's existing 2012.
- **E-Golf is thin:** only 1 fault, What Car's note that three recalls on the standard Golf of that period "could also affect" the e-Golf. Not padded, as agreed. Engine bhp comes from Parkers (113bhp early, 133bhp from 03/17); What Car says 134bhp for the facelift.
- **Corsa gearbox clash:** Auto Express says only the 89bhp 1.4 petrol came with the Easytronic auto. Parkers also lists auto versions of the 1.3 CDTi (95bhp). The file follows Auto Express (manual only for the diesel).
- **Focus ST bhp:** Auto Express gives 247bhp (2.0 petrol) and 182bhp (2.0 TDCi). The live seed data had 250 and 185. I used the Auto Express figures.
- **Golf Mk7 years:** the page says 2012-2020, but Auto Express dates the Mk7 from 2013. I kept the page's years.
- **Fiesta ST start year:** Auto Express says the Mk7 ST launched in spring 2012; the page says 2013. I kept 2013. Auto Express also calls the 2008-2017 Fiesta "Mk6" in its text and URL, while the live page calls it Mk7. It's the same car.
- **Gearboxes:** where a review didn't state the gearbox, it was inferred from Parkers version names (auto versions are labelled "auto"). This applies to many mainstream models. Gearboxes stated by a review: Fiesta ST and Focus ST (six-speed manual; diesel ST also PowerShift), Astra VXR (six-speed M32 manual), Transit 2.2 TDCi (six-speed manual), Corsa (Easytronic on the 89bhp 1.4).
- **Costs:** no cost pairs in batch 1. The Astra VXR turbo cost (around £750 supplied and fitted, or about £200 for the actuator, per Autocar) is a single figure, so it's only in the description.
- **Engine lists are not exhaustive.** They list the main UK engines seen in the sources; rare or later specials may be missing (e.g. the Corsa VXR 202bhp, Fiesta ST on the Fiesta page).
- **bhp rounding:** manufacturer PS figures and UK bhp differ by 1-2 (e.g. 1.0 EcoBoost "125bhp" in names but 123bhp on Parkers). I used the bhp figures as stated by the source.
