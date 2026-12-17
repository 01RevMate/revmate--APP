# Browse Cars fill-in: batch 4 review (Land Rover, Peugeot, Suzuki, Tesla, Volvo)

Drafted 16 Dec 2026 (UK time). Read-only: nothing was changed in the app, no PRs and no Lovable calls.
8 pages written to this folder. Every file is valid JSON, keeps the exact live make, model and generation, and passes the fault-library length checks. Every cited URL is a page saved in ../sources/ that loaded on 16 Dec 2026.
None of the six empty "All years" community pages are in these makes, so there was nothing extra to fill.

| Page | Faults | Notes |
|---|---|---|
| Land Rover Defender 90/110 Td5 | 5 | Td5 bhp left null |
| Land Rover Discovery Series 1 | 5 | 300Tdi bhp corrected (see below) |
| Land Rover Range Rover Classic | 5 | engine bhp corrected (see below) |
| Land Rover Range Rover Evoque L538 | 5 | |
| Peugeot 208 Mk1 | 4 | |
| Suzuki Jimny SN413 (Mk2) | 5 | |
| Tesla Model 3 "2017" | 5 | generation label flagged |
| Volvo XC60 Mk2 | 5 | one cost pair (ERAD) |

## Corrections to live specs (sourced values used in car_info)
- **Range Rover Classic:** the live page has 3.5 V8 135bhp and 3.9 V8 182bhp. Auto Express's spec table gives 3.5 V8 (1971-1983) **125bhp**, 3.5 EFi (1986-on) **165bhp**, 3.9 EFi (1989-1996) **185bhp**, 4.2 **200bhp**, 2.4 VM turbo diesel **112bhp** and later 2.5 Tdi **119bhp**. The engine list was rewritten to those.
- **Discovery Series 1:** the live page has 300 Tdi 111bhp. Land Rover Monthly's engine table gives 200Tdi/300Tdi **112bhp**. The same table gives 3.5 V8 carb **144.5bhp** (kept as a decimal), 3.5 V8i pre-1994 **163bhp**, 3.9 V8 1994 **180bhp** (matches live) and 2.0 Mpi **134bhp**.
- **Years:** all batch 4 year ranges match the sources, apart from the Tesla label below.

## Flags
- **Tesla Model 3 generation label "2017":** kept exactly as on the live page, as decided. 2017 is the US launch year; Auto Express says UK deliveries began in spring 2019, which matches the live year_start of 2019. Worth renaming later if Jordan wants.
- **Tesla bhp:** all three versions have bhp null. No used-guide source gave bhp for the UK 2019-on versions; the Autocar figures found are for the newer car.
- **Defender Td5 bhp:** left null as decided. The engine seller's blog was not used.
- **Peugeot 208 diesels:** the live page lists "1.6 BlueHDi", but the Auto Express engines page gives diesel outputs without the BlueHDi name, so the diesels are listed as "1.4 diesel" and "1.6 diesel" with their bhp.
- **Land Rover classics:** sources are Classics World, Land Rover Monthly, Classic & Sports Car, Auto Express and Autocar buying guides. All loaded fine.

## Costs
- **Volvo XC60 plug-in hybrid ERAD:** typical_cost_low 9000, typical_cost_high 10000, with cost_source_url pointing to the What Car? reliability page. The same page says specialist repairs are around £3,000-£4,000, and that is mentioned in the description.
- Single-figure costs are in descriptions only: Jimny soft top up to £500 plus fitting (What Car?).

## Sources that failed
- Honest John /carbycar/ pages now redirect to "Drive" reviews of current models, so they weren't used.
- Discovery 1 carb V8: source gives 144.5bhp, rounded to 145 because power_bhp must be a whole number.
