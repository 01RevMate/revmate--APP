-- RevMate Browse Cars fill-in: batch3
-- Updates car info on 12 EXISTING car pages and adds up to 44 editorial faults.
-- UPDATE-only on cars (no new cars, status untouched). Faults are only inserted, never updated or deleted;
-- a fault is skipped if that car already has a fault with the same title. Safe to run twice.
-- Pages that are car-info only (existing faults untouched): Fiesta Mk7, Focus Mk3, Golf Mk7, Qashqai J11.
-- Generated from browse-fill/batch3/*.json on 16 Dec 2026. Run as a whole.

BEGIN;

-- Honda Civic Mk10  (batch3/honda-civic-mk10.json)
UPDATE public.cars SET
  year_start = 2017,
  year_end = 2022,
  body_type = 'Hatchback',
  engine_options = $rm$[{"name":"1.0 VTEC Turbo","power_bhp":127,"fuel":"Petrol","gearbox":null},{"name":"1.5 VTEC Turbo","power_bhp":179,"fuel":"Petrol","gearbox":null},{"name":"1.6 i-DTEC","power_bhp":118,"fuel":"Diesel","gearbox":null},{"name":"2.0 VTEC Turbo (Type R)","power_bhp":315,"fuel":"Petrol","gearbox":null}]$rm$::jsonb,
  summary = 'Tenth-generation Civic, on UK sale from April 2017 with turbocharged 1.0 and 1.5 petrols, a 1.6 diesel from 2018 and the Type R hot hatch; roomy, refined and praised for dependability.',
  source_url = 'https://www.autoexpress.co.uk/honda/civic/355557/used-honda-civic-mk10-2017-2022-review-and-buyers-guide'
WHERE make = 'Honda' AND model = 'Civic' AND generation = 'Mk10';

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Squealing brakes', 'Some Mk10 Civic owners have reported brakes that squeal. What Car? says Honda knows about the problem and is working on a fix, but warns a noisy set may not be easy to put right.', 'editorial', 'https://www.whatcar.com/honda/civic/hatchback/used-review/n898/reliability', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Honda' AND c.model = 'Civic' AND c.generation = 'Mk10'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Squealing brakes');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Apple CarPlay connection problems', 'Apple CarPlay is standard from SR trim upwards, but some owners have told Auto Express they have had trouble getting it to work as it should. Test phone connection on a viewing.', 'editorial', 'https://www.autoexpress.co.uk/honda/civic/355557/used-honda-civic-mk10-2017-2022-review-and-buyers-guide', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Honda' AND c.model = 'Civic' AND c.generation = 'Mk10'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Apple CarPlay connection problems');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Electrical, paintwork and light niggles', 'What Car? advises checking the electrics on a used Mk10 because some owners have mentioned electrical niggles, and looking closely at the paintwork and lights, which have also been a source of concern.', 'editorial', 'https://www.whatcar.com/honda/civic/hatchback/used-review/n898/reliability', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Honda' AND c.model = 'Civic' AND c.generation = 'Mk10'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Electrical, paintwork and light niggles');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'DPF and EGR faults on diesels', 'Diesel Mk10 owners have reported occasional diesel particulate filter and exhaust gas recirculation (EGR) faults, especially when the car is mostly used for short trips around town.', 'editorial', 'https://www.whatcar.com/honda/civic/hatchback/used-review/n898/reliability', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Honda' AND c.model = 'Civic' AND c.generation = 'Mk10'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'DPF and EGR faults on diesels');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Fuel pump recall (2018-2019 cars)', 'In August 2020 Honda recalled some Mk10 Civics built between January 2018 and March 2019 that had faulty fuel pumps. The pump could starve the engine of fuel and make it cut out while driving.', 'editorial', 'https://www.autoexpress.co.uk/honda/civic/355557/used-honda-civic-mk10-2017-2022-review-and-buyers-guide', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Honda' AND c.model = 'Civic' AND c.generation = 'Mk10'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Fuel pump recall (2018-2019 cars)');

-- Honda Civic Type R FN2  (batch3/honda-civic-type-r-fn2.json)
UPDATE public.cars SET
  year_start = 2007,
  year_end = 2011,
  body_type = 'Hatchback',
  engine_options = $rm$[{"name":"2.0 i-VTEC K20Z4","power_bhp":198,"fuel":"Petrol","gearbox":"6-speed manual"}]$rm$::jsonb,
  summary = 'UK-built FN2 Civic Type R (2007-2011), the last naturally aspirated Type R, with a high-revving 2.0 VTEC engine and six-speed manual; a bargain used hot hatch that rewards careful inspection.',
  source_url = 'https://www.evo.co.uk/honda/civic-type-r/15879/used-honda-civic-type-r-fn2-2007-2011-review-and-specs'
WHERE make = 'Honda' AND model = 'Civic Type R' AND generation = 'FN2';

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Engine oil consumption', 'The K20 engine is tough but uses some oil naturally, so owners need to check the level regularly. evo says regular oil top-ups matter, and Fast Car suggests allowing for a timing chain renewal on high-mileage cars, at around £600.', 'editorial', 'https://www.evo.co.uk/honda/civic-type-r/15879/used-honda-civic-type-r-fn2-2007-2011-review-and-specs', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Honda' AND c.model = 'Civic Type R' AND c.generation = 'FN2'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Engine oil consumption');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Gearbox synchro wear', 'evo says FN2s are known for second-gear synchro trouble, while Fast Car says 2007 cars often have third-gear synchro wear that makes the gear feel notchy and can let it jump out. Try every gear on a test drive.', 'editorial', 'https://www.evo.co.uk/honda/civic-type-r/15879/used-honda-civic-type-r-fn2-2007-2011-review-and-specs', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Honda' AND c.model = 'Civic Type R' AND c.generation = 'FN2'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Gearbox synchro wear');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Roof corrosion where it meets the windscreen', 'Rust is known to form on the roof where it meets the sloping windscreen, according to evo. Fast Car says roof paint can bubble where the rubber seal along the top of the windscreen wears into it.', 'editorial', 'https://www.evo.co.uk/honda/civic-type-r/15879/used-honda-civic-type-r-fn2-2007-2011-review-and-specs', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Honda' AND c.model = 'Civic Type R' AND c.generation = 'FN2'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Roof corrosion where it meets the windscreen');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Rear beam axle rust and water in the boot', 'evo says the FN2''s rear beam axle can be a problem later in life because it is prone to rust, and that FN2s are known to let water in, so check the boot carpet for damp. Fast Car adds that water often gets past the seals of the boot lid light strip.', 'editorial', 'https://www.evo.co.uk/honda/civic-type-r/15879/used-honda-civic-type-r-fn2-2007-2011-review-and-specs', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Honda' AND c.model = 'Civic Type R' AND c.generation = 'FN2'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Rear beam axle rust and water in the boot');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Door rust on pre-facelift cars', 'On cars built before the 2008 facelift, the rubber seal at the top of the doors near the B-pillar can hold water, which starts the doors rusting. Facelifted cars got a redesigned seal.', 'editorial', 'https://www.fastcar.co.uk/tuning-tech-guides/honda-civic-type-r-fn2-buyers-guide/', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Honda' AND c.model = 'Civic Type R' AND c.generation = 'FN2'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Door rust on pre-facelift cars');

-- Hyundai Tucson TL  (batch3/hyundai-tucson-tl.json)
UPDATE public.cars SET
  year_start = 2015,
  year_end = 2020,
  body_type = 'SUV',
  engine_options = $rm$[{"name":"1.6 GDi","power_bhp":null,"fuel":"Petrol","gearbox":null},{"name":"1.6 T-GDi","power_bhp":175,"fuel":"Petrol","gearbox":null},{"name":"1.7 CRDi","power_bhp":115,"fuel":"Diesel","gearbox":null},{"name":"2.0 CRDi 135","power_bhp":135,"fuel":"Diesel","gearbox":null},{"name":"2.0 CRDi 175/182","power_bhp":175,"fuel":"Diesel","gearbox":null}]$rm$::jsonb,
  summary = 'Third-generation Tucson, sold in the UK from September 2015 to 2020 as the ix35''s replacement, with 1.6 petrols and 1.6, 1.7 and 2.0 diesels; practical and well equipped, with a comfy ride.',
  source_url = 'https://www.autoexpress.co.uk/hyundai/tucson/104854/used-hyundai-tucson-mk3-2015-2020-review-and-buyers-guide'
WHERE make = 'Hyundai' AND model = 'Tucson' AND generation = 'TL';

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Clutch judder on manual diesels', 'Auto Express says manual diesel Tucsons can suffer from clutch judder, and that a redesigned clutch is available as a fix.', 'editorial', 'https://www.autoexpress.co.uk/hyundai/tucson/104854/used-hyundai-tucson-mk3-2015-2020-review-and-buyers-guide', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Hyundai' AND c.model = 'Tucson' AND c.generation = 'TL'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Clutch judder on manual diesels');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Clutch wear and flywheel faults', 'What Car? says several owners have reported heavy clutch wear and flywheel faults that led to costly repairs, even under warranty. On a manual, check the clutch pedal moves freely, with no slip or odd feel.', 'editorial', 'https://www.whatcar.com/hyundai/tucson/4x4/used-review/n17892/reliability', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Hyundai' AND c.model = 'Tucson' AND c.generation = 'TL'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Clutch wear and flywheel faults');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Electrical glitches', 'A few Tucson owners have told What Car? about electrical glitches, so it is worth testing the electrics carefully, including the button that opens the boot.', 'editorial', 'https://www.whatcar.com/hyundai/tucson/4x4/used-review/n17892/reliability', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Hyundai' AND c.model = 'Tucson' AND c.generation = 'TL'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Electrical glitches');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Bonnet safety catch recall', 'In July 2016 Hyundai recalled 14,775 Mk3 Tucsons built up to 15 March 2016 because the bonnet safety catch could fail and let the bonnet fly up at speed. The warning light for it was also faulty, so that was fixed too.', 'editorial', 'https://www.autoexpress.co.uk/hyundai/tucson/104854/used-hyundai-tucson-mk3-2015-2020-review-and-buyers-guide', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Hyundai' AND c.model = 'Tucson' AND c.generation = 'TL'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Bonnet safety catch recall');

-- Kia Sportage QL  (batch3/kia-sportage-ql.json)
UPDATE public.cars SET
  year_start = 2016,
  year_end = 2021,
  body_type = 'SUV',
  engine_options = $rm$[{"name":"1.6 GDi","power_bhp":130,"fuel":"Petrol","gearbox":null},{"name":"1.6 T-GDi","power_bhp":174,"fuel":"Petrol","gearbox":null},{"name":"1.7 CRDi","power_bhp":114,"fuel":"Diesel","gearbox":null},{"name":"2.0 CRDi 134","power_bhp":134,"fuel":"Diesel","gearbox":null},{"name":"2.0 CRDi 182","power_bhp":182,"fuel":"Diesel","gearbox":null},{"name":"1.6 CRDi","power_bhp":114,"fuel":"Diesel","gearbox":null}]$rm$::jsonb,
  summary = 'Fourth-generation Sportage, in UK showrooms from February 2016 to 2022, with 1.6 petrols and 1.6, 1.7 and 2.0 diesels; a spacious, comfortable family SUV that is easy to drive.',
  source_url = 'https://www.autoexpress.co.uk/kia/sportage/360729/used-kia-sportage-mk4-2016-2021-review-and-buyers-guide-popular-very-good'
WHERE make = 'Kia' AND model = 'Sportage' AND generation = 'QL';

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Factory tyres perishing early', 'On the 2016-2021 Mk4, Auto Express says there are reports of the original tyres perishing early, which led many owners to switch to other premium brands.', 'editorial', 'https://www.autoexpress.co.uk/kia/sportage/360729/used-kia-sportage-mk4-2016-2021-review-and-buyers-guide-popular-very-good', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Kia' AND c.model = 'Sportage' AND c.generation = 'QL'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Factory tyres perishing early');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Poor reliability on 2018-2022 diesels', 'In What Car?''s reliability survey the diesel Mk4 scored poorly, finishing last in its class, while the petrol did much better. Diesels built 2016-2018 held up well, but those built 2018-2022 did not.', 'editorial', 'https://www.whatcar.com/kia/sportage/4x4/used-review/n17426/reliability', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Kia' AND c.model = 'Sportage' AND c.generation = 'QL'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Poor reliability on 2018-2022 diesels');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Diesel particulate filter clogging', 'Diesel Sportages have a particulate filter that needs regular high-speed runs to burn itself clean. If it clogs, it has to be replaced, and What Car? notes DPF replacements are not cheap.', 'editorial', 'https://www.whatcar.com/kia/sportage/4x4/used-review/n17426/reliability', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Kia' AND c.model = 'Sportage' AND c.generation = 'QL'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Diesel particulate filter clogging');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Sat-nav and starting faults', 'What Car? says this generation has had very few reported faults, but there have been some problems with non-engine electrics, mainly the sat-nav (where fitted) and the starting procedure.', 'editorial', 'https://www.whatcar.com/kia/sportage/4x4/used-review/n17426/reliability', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Kia' AND c.model = 'Sportage' AND c.generation = 'QL'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Sat-nav and starting faults');

-- Mazda MX-5 ND  (batch3/mazda-mx-5-nd.json)
UPDATE public.cars SET
  year_start = 2015,
  year_end = NULL,
  body_type = 'Convertible',
  engine_options = $rm$[{"name":"1.5 Skyactiv-G","power_bhp":129,"fuel":"Petrol","gearbox":null},{"name":"2.0 Skyactiv-G (to 2018)","power_bhp":158,"fuel":"Petrol","gearbox":null},{"name":"2.0 Skyactiv-G (from 2018)","power_bhp":181,"fuel":"Petrol","gearbox":null}]$rm$::jsonb,
  summary = 'Fourth-generation MX-5, on sale since April 2015, a light two-seat roadster with 1.5 and 2.0 petrol engines, joined by the folding hard-top RF in 2017; great to drive and highly rated for reliability.',
  source_url = 'https://www.autoexpress.co.uk/mazda/mx-5/65298/used-mazda-mx-5-review'
WHERE make = 'Mazda' AND model = 'MX-5' AND generation = 'ND';

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Gearbox problems and failures', 'PistonHeads says some ND owners have had gearbox problems or total failures. Some were track cars, but gently driven, low-mileage cars have also had trouble selecting first to second or third to second, sometimes under 2,000 miles.', 'editorial', 'https://www.pistonheads.com/news/ph-buying-guides/mazda-mx-5-nd--ph-used-buying-guide/44031', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Mazda' AND c.model = 'MX-5' AND c.generation = 'ND'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Gearbox problems and failures');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'i-ELOOP stop-start overheating recall', 'Some cars built between May 2015 and April 2017 had a fault with the i-ELOOP stop-start system that could make it overheat and, in extreme cases, catch fire. A Mazda dealer can check whether the fix has been done.', 'editorial', 'https://www.whatcar.com/mazda/mx-5/sports/used-review/n855/reliability', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Mazda' AND c.model = 'MX-5' AND c.generation = 'ND'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'i-ELOOP stop-start overheating recall');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Automatic gearbox unwanted downshifts', 'Automatic NDs built between October 2016 and November 2018 could drop into a lower gear without the driver asking. The recall fix is a gearbox software update at a Mazda dealer.', 'editorial', 'https://www.whatcar.com/mazda/mx-5/sports/used-review/n855/reliability', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Mazda' AND c.model = 'MX-5' AND c.generation = 'ND'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Automatic gearbox unwanted downshifts');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Brake calipers knocking or seizing', 'PistonHeads says MX-5 brake calipers have a history of seizing, and the rear calipers on the ND can knock as the slider pins move, which can be mistaken for suspension noise.', 'editorial', 'https://www.pistonheads.com/news/ph-buying-guides/mazda-mx-5-nd--ph-used-buying-guide/44031', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Mazda' AND c.model = 'MX-5' AND c.generation = 'ND'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Brake calipers knocking or seizing');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Hub carrier bush failure', 'Some ND owners have had the hub carrier bushes fail. PistonHeads says this is not cheap to fix because a complete new hub is needed.', 'editorial', 'https://www.pistonheads.com/news/ph-buying-guides/mazda-mx-5-nd--ph-used-buying-guide/44031', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Mazda' AND c.model = 'MX-5' AND c.generation = 'ND'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Hub carrier bush failure');

-- Nissan Juke F15  (batch3/nissan-juke-f15.json)
UPDATE public.cars SET
  year_start = 2010,
  year_end = 2019,
  body_type = 'SUV',
  engine_options = $rm$[{"name":"1.6 (non-turbo)","power_bhp":93,"fuel":"Petrol","gearbox":null},{"name":"1.2 DIG-T","power_bhp":113,"fuel":"Petrol","gearbox":null},{"name":"1.6 DIG-T","power_bhp":187,"fuel":"Petrol","gearbox":null},{"name":"1.5 dCi","power_bhp":108,"fuel":"Diesel","gearbox":null}]$rm$::jsonb,
  summary = 'First-generation Juke (2010-2019), the small crossover with bold looks, offered with 1.6 and 1.2 petrols, turbo DIG-T petrols including Nismo versions, and a 1.5 dCi diesel; generally robust and reliable.',
  source_url = 'https://www.autoexpress.co.uk/nissan/juke/20630/used-nissan-juke-mk1-2010-2019-review-problems-recalls'
WHERE make = 'Nissan' AND model = 'Juke' AND generation = 'F15';

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Air-con pipe can shear', 'On the 2010-2019 Mk1 Juke, the pipe to the air-con pump can break, leaving no cold air. Auto Express says fixing it can easily cost more than £500.', 'editorial', 'https://www.autoexpress.co.uk/nissan/juke/20630/used-nissan-juke-mk1-2010-2019-review-problems-recalls', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Nissan' AND c.model = 'Juke' AND c.generation = 'F15'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Air-con pipe can shear');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Bumper rubbing paint (early cars)', 'Tight panel gaps on early Mk1s could let the bumpers rub against nearby panels and damage the paint.', 'editorial', 'https://www.autoexpress.co.uk/nissan/juke/20630/used-nissan-juke-mk1-2010-2019-review-problems-recalls', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Nissan' AND c.model = 'Juke' AND c.generation = 'F15'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Bumper rubbing paint (early cars)');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Split driver''s seat side panels', 'Check the side bolster of the driver''s seat. Splits and failed stitching are common, especially on leather seats.', 'editorial', 'https://www.autoexpress.co.uk/nissan/juke/20630/used-nissan-juke-mk1-2010-2019-review-problems-recalls', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Nissan' AND c.model = 'Juke' AND c.generation = 'F15'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Split driver''s seat side panels');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Fragile parcel shelf fixings', 'The clips that hold the parcel shelf are very fragile and break easily, and Auto Express says some owners simply take the shelf out altogether.', 'editorial', 'https://www.autoexpress.co.uk/nissan/juke/20630/used-nissan-juke-mk1-2010-2019-review-problems-recalls', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Nissan' AND c.model = 'Juke' AND c.generation = 'F15'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Fragile parcel shelf fixings');

-- Nissan Qashqai J11  (batch3/nissan-qashqai-j11.json)  [car info only]
UPDATE public.cars SET
  year_start = 2014,
  year_end = 2021,
  body_type = 'SUV',
  engine_options = $rm$[{"name":"1.2 DIG-T","power_bhp":113,"fuel":"Petrol","gearbox":null},{"name":"1.6 DIG-T","power_bhp":160,"fuel":"Petrol","gearbox":null},{"name":"1.3 DIG-T 140 (post-facelift)","power_bhp":138,"fuel":"Petrol","gearbox":"6-speed manual"},{"name":"1.3 DIG-T 160 (post-facelift)","power_bhp":158,"fuel":"Petrol","gearbox":null},{"name":"1.5 dCi","power_bhp":109,"fuel":"Diesel","gearbox":null},{"name":"1.6 dCi","power_bhp":128,"fuel":"Diesel","gearbox":null},{"name":"1.7 dCi (post-facelift)","power_bhp":148,"fuel":"Diesel","gearbox":null}]$rm$::jsonb,
  summary = 'Second-generation Qashqai (2014-2021), the family crossover with 1.2 and later 1.3 DIG-T petrols and 1.5, 1.6 and 1.7 dCi diesels; practical and comfortable, though owners rated its reliability only averagely.',
  source_url = 'https://www.autoexpress.co.uk/nissan/qashqai/86843/used-nissan-qashqai-mk2-2014-2020-review'
WHERE make = 'Nissan' AND model = 'Qashqai' AND generation = 'J11';

-- Renault Clio Mk4  (batch3/renault-clio-mk4.json)
UPDATE public.cars SET
  year_start = 2012,
  year_end = 2019,
  body_type = 'Hatchback',
  engine_options = $rm$[{"name":"1.2 16v","power_bhp":null,"fuel":"Petrol","gearbox":"5-speed manual"},{"name":"0.9 TCe 75","power_bhp":74,"fuel":"Petrol","gearbox":null},{"name":"0.9 TCe 90","power_bhp":89,"fuel":"Petrol","gearbox":null},{"name":"1.2 TCe 120","power_bhp":null,"fuel":"Petrol","gearbox":null},{"name":"1.5 dCi 90","power_bhp":null,"fuel":"Diesel","gearbox":null},{"name":"1.5 dCi 110","power_bhp":null,"fuel":"Diesel","gearbox":"6-speed manual"}]$rm$::jsonb,
  summary = 'Fourth-generation Clio (2012-2019), a stylish supermini with 1.2 and 0.9 TCe petrols, a 1.2 TCe 120 and 1.5 dCi diesels; later cars are better built, and reliability is about average for its age.',
  source_url = 'https://www.autoexpress.co.uk/renault/clio/95102/used-renault-clio-mk4-2012-2019-review-problems-recalls'
WHERE make = 'Renault' AND model = 'Clio' AND generation = 'Mk4';

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Failing ignition coils', 'On the 2012-2019 Mk4, ignition coils can fail and cause poor running. Auto Express puts a replacement coil at around £40 plus fitting.', 'editorial', 'https://www.autoexpress.co.uk/renault/clio/95102/used-renault-clio-mk4-2012-2019-review-problems-recalls', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Renault' AND c.model = 'Clio' AND c.generation = 'Mk4'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Failing ignition coils');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Weak tyre pressure and ABS sensors', 'Mk4 tyre pressure sensors aren''t very robust and have to be replaced if they fail. ABS sensors can fail too, shown by a warning light.', 'editorial', 'https://www.autoexpress.co.uk/renault/clio/95102/used-renault-clio-mk4-2012-2019-review-problems-recalls', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Renault' AND c.model = 'Clio' AND c.generation = 'Mk4'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Weak tyre pressure and ABS sensors');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Axle, suspension and electrical faults', 'What Car? says the most common problems in its reliability data for this Clio are axle and suspension faults and electrical faults. Listen for knocks on a test drive and check the electric windows and touchscreen.', 'editorial', 'https://www.whatcar.com/renault/clio/hatchback/used-review/n791/reliability', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Renault' AND c.model = 'Clio' AND c.generation = 'Mk4'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Axle, suspension and electrical faults');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Mk4 recalls: brake hoses, wheels', 'The Mk4 had eight recalls, including front brake hoses chafing on the wheelarch liner, fuel leaks, wheels coming loose, a detaching rear spoiler and rear seat hinges that could fail in a crash.', 'editorial', 'https://www.autoexpress.co.uk/renault/clio/95102/used-renault-clio-mk4-2012-2019-review-problems-recalls', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Renault' AND c.model = 'Clio' AND c.generation = 'Mk4'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Mk4 recalls: brake hoses, wheels');

-- Renault Clio RS 197/200 (Mk3)  (batch3/renault-clio-rs-197-200-mk3.json)
UPDATE public.cars SET
  year_start = 2006,
  year_end = 2012,
  body_type = 'Hatchback',
  engine_options = $rm$[{"name":"2.0 16v F4R (197)","power_bhp":194,"fuel":"Petrol","gearbox":"6-speed manual"},{"name":"2.0 16v F4R (200)","power_bhp":197,"fuel":"Petrol","gearbox":"6-speed manual"}]$rm$::jsonb,
  summary = 'Renaultsport Clio 197 and 200, the hot Mk3 Clio sold from 2006 to 2012 with a high-revving naturally aspirated 2.0 and six-speed manual; loved for its chassis, with the Cup option adding a firmer set-up.',
  source_url = 'https://www.evo.co.uk/renault/clio/6210/renault-sport-clio-197200-history-specs-and-buying-guide'
WHERE make = 'Renault' AND model = 'Clio RS' AND generation = '197/200 (Mk3)';

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Gearbox synchro wear', 'The six-speed gearbox is known for wearing its synchros early, often noticed when changing down into third. Autocar says early 197s wore third and fourth gear synchros quickly, and second can be a problem too. Check the shifts on a test drive.', 'editorial', 'https://www.evo.co.uk/renault/clio/6210/renault-sport-clio-197200-history-specs-and-buying-guide', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Renault' AND c.model = 'Clio RS' AND c.generation = '197/200 (Mk3)'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Gearbox synchro wear');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Worn steering link rods and racks', 'evo says the steering link rods tend to wear, though they are cheap to replace. A clunk from the steering can mean a failing rack; evo puts a complete rack at £400-500 from Renault, and says a failed power steering motor could cost close to £1,000.', 'editorial', 'https://www.evo.co.uk/renault/clio/6210/renault-sport-clio-197200-history-specs-and-buying-guide', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Renault' AND c.model = 'Clio RS' AND c.generation = '197/200 (Mk3)'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Worn steering link rods and racks');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Electric window failures', 'Autocar quotes an owner whose electric windows packed up, calling it a common fault caused by blocked windscreen drain holes.', 'editorial', 'https://www.autocar.co.uk/car-news/used-cars-used-car-buying-guides/used-car-buying-guide-renaultsport-clio-197', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Renault' AND c.model = 'Clio RS' AND c.generation = '197/200 (Mk3)'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Electric window failures');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Worn seat bolsters and steering wheel', 'Standard seats and Recaros both tend to wear on the outer bolsters, and the top layer of leather on the steering wheel can peel. evo says retrimming costs around £50 per seat bolster.', 'editorial', 'https://www.evo.co.uk/renault/clio/6210/renault-sport-clio-197200-history-specs-and-buying-guide', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Renault' AND c.model = 'Clio RS' AND c.generation = '197/200 (Mk3)'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Worn seat bolsters and steering wheel');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Front swivel hub ball joints failing', 'Autocar says the front swivel hub ball joints can fail. To check, turn the wheel from lock to lock and listen for creaking, and feel for the car pulling left or right at motorway speeds.', 'editorial', 'https://www.autocar.co.uk/car-news/used-cars-used-car-buying-guides/used-car-buying-guide-renaultsport-clio-197', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Renault' AND c.model = 'Clio RS' AND c.generation = '197/200 (Mk3)'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Front swivel hub ball joints failing');

-- Toyota Corolla E210  (batch3/toyota-corolla-e210.json)
UPDATE public.cars SET
  year_start = 2019,
  year_end = NULL,
  body_type = 'Hatchback',
  engine_options = $rm$[{"name":"1.8 Hybrid","power_bhp":120,"fuel":"Hybrid","gearbox":"CVT automatic"},{"name":"2.0 Hybrid","power_bhp":178,"fuel":"Hybrid","gearbox":"CVT automatic"},{"name":"1.2 Turbo (to Dec 2019)","power_bhp":114,"fuel":"Petrol","gearbox":"Manual"}]$rm$::jsonb,
  summary = 'Twelfth-generation Corolla, launched in spring 2019 as hatchback, Touring Sports estate and saloon, mainly with 1.8 and 2.0 hybrids; comfortable and efficient, and generally very reliable.',
  source_url = 'https://www.autoexpress.co.uk/toyota/corolla/359016/used-toyota-corolla-mk12-2019-date-review'
WHERE make = 'Toyota' AND model = 'Corolla' AND generation = 'E210';

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, '12-volt battery, bodywork and infotainment', 'In What Car?''s reliability survey, 12% of Corolla owners said their cars had problems with the 12-volt battery, the bodywork or the sat-nav and infotainment system. Most were fixed quickly, and any bills were no more than £200.', 'editorial', 'https://www.whatcar.com/toyota/corolla/hatchback/used-review/n20451/reliability', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Toyota' AND c.model = 'Corolla' AND c.generation = 'E210'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = '12-volt battery, bodywork and infotainment');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'High-pressure fuel pump recall', 'In June 2021, 5,440 cars built up to October 2019, including Corollas plus some Auris and C-HR models, were recalled because the high-pressure fuel pump could become damaged over time. The fix was a new pump.', 'editorial', 'https://www.autoexpress.co.uk/toyota/corolla/359016/used-toyota-corolla-mk12-2019-date-review', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Toyota' AND c.model = 'Corolla' AND c.generation = 'E210'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'High-pressure fuel pump recall');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'eCall emergency system recall', 'In May 2019, 3,484 Corollas and RAV4s built between October 2018 and April 2019 were recalled because the eCall emergency calling system had not been activated. A software update fixed it.', 'editorial', 'https://www.autoexpress.co.uk/toyota/corolla/359016/used-toyota-corolla-mk12-2019-date-review', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Toyota' AND c.model = 'Corolla' AND c.generation = 'E210'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'eCall emergency system recall');

-- Toyota Land Cruiser J80  (batch3/toyota-land-cruiser-j80.json)
UPDATE public.cars SET
  year_start = 1989,
  year_end = 1998,
  body_type = 'SUV',
  engine_options = $rm$[{"name":"4.2 1HD-T Turbo Diesel","power_bhp":null,"fuel":"Diesel","gearbox":"5-speed manual"},{"name":"4.5 1FZ-FE Petrol","power_bhp":null,"fuel":"Petrol","gearbox":"4-speed auto"},{"name":"4.0 3F-E Petrol","power_bhp":156,"fuel":"Petrol","gearbox":"5-speed manual"}]$rm$::jsonb,
  summary = 'J80 Land Cruiser, launched in 1989 and replaced in most markets by the J100 in 1998; a five-door, coil-sprung 4x4 that mixed off-road toughness with more comfort, and is now a sought-after classic.',
  source_url = 'https://www.octane-magazine.com/articles/buying-guides/toyota-land-cruiser-j80-buying-guide-history-and-review/'
WHERE make = 'Toyota' AND model = 'Land Cruiser' AND generation = 'J80';

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Chassis and underbody rust', 'Octane advises checking for underbody damage and looking at the general condition of the chassis, because rust can take hold there. Its buying advice is to look after the underside.', 'editorial', 'https://www.octane-magazine.com/articles/buying-guides/toyota-land-cruiser-j80-buying-guide-history-and-review/', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Toyota' AND c.model = 'Land Cruiser' AND c.generation = 'J80'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Chassis and underbody rust');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Missed servicing despite tough reputation', 'Because the J80 has a reputation for reliability, some have not been serviced regularly, so Octane says to make sure there is proof of regular servicing. Many have covered over 200,000 miles, which it says is no worry.', 'editorial', 'https://www.octane-magazine.com/articles/buying-guides/toyota-land-cruiser-j80-buying-guide-history-and-review/', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Toyota' AND c.model = 'Land Cruiser' AND c.generation = 'J80'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Missed servicing despite tough reputation');

-- Toyota Yaris XP130  (batch3/toyota-yaris-xp130.json)
UPDATE public.cars SET
  year_start = 2011,
  year_end = 2020,
  body_type = 'Hatchback',
  engine_options = $rm$[{"name":"1.0 VVT-i","power_bhp":68,"fuel":"Petrol","gearbox":null},{"name":"1.33 VVT-i","power_bhp":98,"fuel":"Petrol","gearbox":null},{"name":"1.5 Hybrid","power_bhp":98,"fuel":"Hybrid","gearbox":"CVT automatic"},{"name":"1.4 diesel","power_bhp":89,"fuel":"Diesel","gearbox":null}]$rm$::jsonb,
  summary = 'Third-generation Yaris (2011-2020), a small supermini with 1.0 and 1.33 petrols, a 1.5 hybrid and a 1.4 diesel; known for reliability, with a five-year warranty on later cars.',
  source_url = 'https://www.autoexpress.co.uk/used-toyota-yaris-mk3-2011-2020-review-problems-recalls'
WHERE make = 'Toyota' AND model = 'Yaris' AND generation = 'XP130';

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Corrosion behind rear number plate trim', 'On the 2011-2020 Mk3, the trim around the rear number plate can react with the tailgate and cause corrosion. Auto Express says Toyota dealers are aware of it.', 'editorial', 'https://www.autoexpress.co.uk/used-toyota-yaris-mk3-2011-2020-review-problems-recalls', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Toyota' AND c.model = 'Yaris' AND c.generation = 'XP130'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Corrosion behind rear number plate trim');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Multidrive CVT less reliable than manual', 'Auto Express says the Mk3''s Multidrive CVT automatic divides owners and is less reliable than the manual gearbox.', 'editorial', 'https://www.autoexpress.co.uk/used-toyota-yaris-mk3-2011-2020-review-problems-recalls', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Toyota' AND c.model = 'Yaris' AND c.generation = 'XP130'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Multidrive CVT less reliable than manual');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Mk3 recalls: brakes, steering, hubs', 'The Mk3 had eight recalls, including brake fluid leaks, power steering failure, turbo oil leaks, rear hubs working loose and a suspension failure campaign in 2016. Check recall work on any Mk3.', 'editorial', 'https://www.autoexpress.co.uk/used-toyota-yaris-mk3-2011-2020-review-problems-recalls', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Toyota' AND c.model = 'Yaris' AND c.generation = 'XP130'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Mk3 recalls: brakes, steering, hubs');

-- Safety check: abort (roll back) if any page did not match exactly one existing car.
DO $chk$
DECLARE missing text;
BEGIN
  SELECT string_agg(v.make || ' ' || v.model || ' ' || v.generation, ', ') INTO missing
  FROM (VALUES
    ('Honda', 'Civic', 'Mk10'),
    ('Honda', 'Civic Type R', 'FN2'),
    ('Hyundai', 'Tucson', 'TL'),
    ('Kia', 'Sportage', 'QL'),
    ('Mazda', 'MX-5', 'ND'),
    ('Nissan', 'Juke', 'F15'),
    ('Nissan', 'Qashqai', 'J11'),
    ('Renault', 'Clio', 'Mk4'),
    ('Renault', 'Clio RS', '197/200 (Mk3)'),
    ('Toyota', 'Corolla', 'E210'),
    ('Toyota', 'Land Cruiser', 'J80'),
    ('Toyota', 'Yaris', 'XP130')
  ) AS v(make, model, generation)
  WHERE (SELECT count(*) FROM public.cars c WHERE c.make = v.make AND c.model = v.model AND c.generation = v.generation) <> 1;
  IF missing IS NOT NULL THEN RAISE EXCEPTION 'Car page not found exactly once: %', missing; END IF;
END
$chk$;

COMMIT;
