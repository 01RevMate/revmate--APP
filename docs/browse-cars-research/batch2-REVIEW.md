# Browse Cars fill-in: batch 2 review (BMW, Audi, Mercedes-Benz, MINI, Porsche)

Drafted 16 Dec 2026. Read-only research: nothing was written to the app, no Lovable calls, no PRs.
12 pages, one JSON each. Validation: `node /workspace/car-faults/browse-fill/validate.mjs`. Sources saved in `../sources/` (URL on the first line).

| Page | Faults | Notes |
|---|---|---|
| Audi A3 8V | 3 | reused from batch 2 (Mk3 faults) |
| Audi A4 B8 | 4 | |
| Audi RS3 (All years) | 5 | community page |
| BMW 1 Series F20 | 5 | reused |
| BMW 3 Series F30 | 4 | reused |
| BMW 4 Series (All years) | 5 | community page |
| BMW X5 (All years) | 4 | community page |
| Mercedes-Benz A-Class W176 | 3 | reused (Mk3 faults) |
| Mercedes-Benz A45 AMG (All years) | 5 | community page |
| Mercedes-Benz C-Class W205 | 4 | reused |
| MINI Hatch F56 | 5 | reused from batch 2 "MINI Cooper" (Autocar 2014-2024 reliability) |
| Porsche Taycan (All years) | 4 | community page |

## Flags

- **Taycan bhp:** Auto Express gives current-model figures only (RWD 430, 4S 590, Turbo 871bhp). Early (pre-facelift) models have `power_bhp: null`, as agreed; no source gave their bhp. No gearbox is stated for any Taycan, so gearbox is null. year_start 2019 is the launch year (Auto Express); UK deliveries were 2020 (What Car's used review is titled "2020-present").
- **A4 gearbox clash:** What Car says there was "no auto option on the 2.0-litre engines", but Parkers lists auto versions of some 2.0 TDI outputs (143, 150, 177 and 190bhp). The file follows Parkers for those, and What Car for the 118 and 167bhp versions (manual). Worth a manual check.
- **Gearboxes left null** where no source stated them: all BMW 4 Series and X5 engines, the 1 Series 118d and 120d, and all Taycans. Elsewhere, gearboxes not stated in a review were inferred from Parkers version names (auto versions are labelled).
- **A45 cost:** the crankshaft sensor fault has £30-£50 with the Autocar reliability page as `cost_source_url`. It is the only cost pair in batches 1-2. The air-con compressor (over £300, Autocar) is a single figure, so it's mentioned in a description only.
- **RS3:** most faults come from Autocar's guide to the 2011-12 first-generation RS3; one is from What Car on the 2015-20 car. Each title says which. year_end is null (still on sale, per Auto Express's 2026 RS 3 page).
- **X5:** the engine list only covers the 2018-on fourth generation (What Car). Earlier X5 engines weren't sourced. The faults are recalls listed by What Car for the 2018-on car. year_start 1999 (Auto Express).
- **4 Series:** engine list covers the 2013-2020 coupe (What Car) and the 2020-on car (Auto Express). year_end null (still on sale).
- **A45:** bhp differs slightly by source (Autocar 355/376, Parkers 354/375). I used Autocar. The current W177 car is 415bhp (What Car). year_end null.
- **Community "All years" pages** (RS3, 4 Series, X5, A45, Taycan, plus E-Golf in batch 1): car_info covers the model broadly; faults are generation-labelled where they only apply to one generation.
- **MINI:** bhp from What Car. Parkers lists some Cooper S versions at 189 or 175bhp and the One at 100bhp, which differ from What Car's 197 and 101bhp. The later 1.5 One at 100bhp (Parkers) is included as a separate entry. MINI single-figure costs from batch 2 (bush about £30, mirror glass about £20) stay in the descriptions.
- **Recall-type faults:** several faults on the A4, 4 Series, X5, Taycan and A45 are recalls rather than wear-and-tear problems.
