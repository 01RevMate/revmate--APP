-- RevMate Browse Cars fill-in: all 4 batches in one file.
-- Same statements as batch1.sql ... batch4.sql, each batch in its own BEGIN/COMMIT.
-- Run the whole file. If one batch fails, only that batch is rolled back.

-- ===================== batch1 =====================
-- RevMate Browse Cars fill-in: batch1
-- Updates car info on 13 EXISTING car pages and adds up to 42 editorial faults.
-- UPDATE-only on cars (no new cars, status untouched). Faults are only inserted, never updated or deleted;
-- a fault is skipped if that car already has a fault with the same title. Safe to run twice.
-- Pages that are car-info only (existing faults untouched): Fiesta Mk7, Focus Mk3, Golf Mk7, Qashqai J11.
-- Generated from browse-fill/batch1/*.json on 16 Dec 2026. Run as a whole.

BEGIN;

-- Ford Fiesta Mk7  (batch1/ford-fiesta-mk7.json)  [car info only]
UPDATE public.cars SET
  year_start = 2008,
  year_end = 2017,
  body_type = 'Hatchback',
  engine_options = $rm$[{"name":"1.25","power_bhp":59,"fuel":"Petrol","gearbox":"Manual"},{"name":"1.25","power_bhp":81,"fuel":"Petrol","gearbox":"Manual"},{"name":"1.4","power_bhp":94,"fuel":"Petrol","gearbox":"Manual or auto"},{"name":"1.0 EcoBoost","power_bhp":99,"fuel":"Petrol","gearbox":"Manual or auto"},{"name":"1.0 EcoBoost","power_bhp":123,"fuel":"Petrol","gearbox":"Manual"},{"name":"1.0 EcoBoost","power_bhp":138,"fuel":"Petrol","gearbox":"Manual"},{"name":"1.4 TDCi","power_bhp":67,"fuel":"Diesel","gearbox":"Manual"},{"name":"1.6 TDCi","power_bhp":93,"fuel":"Diesel","gearbox":"Manual"},{"name":"1.5 TDCi","power_bhp":73,"fuel":"Diesel","gearbox":"Manual"},{"name":"1.5 TDCi","power_bhp":94,"fuel":"Diesel","gearbox":"Manual"}]$rm$::jsonb,
  summary = 'The sixth-generation Fiesta (called Mk7 in the UK) was the UK''s best-selling car from its 2008 launch until 2017, a small hatch praised for its handling, comfort and low running costs.',
  source_url = 'https://www.autoexpress.co.uk/ford/fiesta/356270/used-ford-fiesta-mk6-2008-2017-review'
WHERE make = 'Ford' AND model = 'Fiesta' AND generation = 'Mk7';

-- Ford Fiesta ST Mk7 (ST180)  (batch1/ford-fiesta-st-mk7-(st180).json)
UPDATE public.cars SET
  year_start = 2013,
  year_end = 2017,
  body_type = 'Hatchback',
  engine_options = $rm$[{"name":"1.6 EcoBoost (ST)","power_bhp":180,"fuel":"Petrol","gearbox":"6-speed manual"},{"name":"1.6 EcoBoost (ST200)","power_bhp":197,"fuel":"Petrol","gearbox":"6-speed manual"}]$rm$::jsonb,
  summary = 'Ford''s three-door Fiesta ST hot hatch, using a 1.6-litre turbo petrol with a six-speed manual, praised by Auto Express for lively handling and strong performance at an affordable price.',
  source_url = 'https://www.autoexpress.co.uk/ford/fiesta/99476/used-ford-fiesta-st-review'
WHERE make = 'Ford' AND model = 'Fiesta ST' AND generation = 'Mk7 (ST180)';

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Door seals coming away from the frame', 'On the Fiesta ST, the door seals can come away from the frame. Auto Express says this lets wind noise in at speed and can allow water to leak into the cabin. Fitting new seals is the fix.', 'editorial', 'https://www.autoexpress.co.uk/ford/fiesta/99476/used-ford-fiesta-st-review', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Ford' AND c.model = 'Fiesta ST' AND c.generation = 'Mk7 (ST180)'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Door seals coming away from the frame');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Windscreen washers stop working', 'The windscreen washers can stop working because the hose under the bonnet gets trapped in the bonnet hinge, which stops the washer fluid flowing.', 'editorial', 'https://www.autoexpress.co.uk/ford/fiesta/99476/used-ford-fiesta-st-review', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Ford' AND c.model = 'Fiesta ST' AND c.generation = 'Mk7 (ST180)'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Windscreen washers stop working');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Fuel filler flap sticks shut', 'The fuel filler flap can stick shut and make refuelling awkward. Auto Express lists greasing the seal, or trimming back one of the plastic lugs on the retaining clip, as cures.', 'editorial', 'https://www.autoexpress.co.uk/ford/fiesta/99476/used-ford-fiesta-st-review', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Ford' AND c.model = 'Fiesta ST' AND c.generation = 'Mk7 (ST180)'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Fuel filler flap sticks shut');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Fiesta Mk7 recalls', 'Auto Express says the Fiesta Mk7 had eight recalls in total: three aimed at diesels and five covering Fiestas generally. The bigger campaigns dealt with exhaust fumes getting into the cabin, rear suspension mounting bolts that failed, and faults with the rear seatbelt buckles.', 'editorial', 'https://www.autoexpress.co.uk/ford/fiesta/99476/used-ford-fiesta-st-review', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Ford' AND c.model = 'Fiesta ST' AND c.generation = 'Mk7 (ST180)'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Fiesta Mk7 recalls');

-- Ford Focus Mk3  (batch1/ford-focus-mk3.json)  [car info only]
UPDATE public.cars SET
  year_start = 2011,
  year_end = 2018,
  body_type = 'Hatchback',
  engine_options = $rm$[{"name":"1.0 EcoBoost","power_bhp":99,"fuel":"Petrol","gearbox":"Manual"},{"name":"1.0 EcoBoost","power_bhp":123,"fuel":"Petrol","gearbox":"Manual or PowerShift auto"},{"name":"1.5 EcoBoost","power_bhp":148,"fuel":"Petrol","gearbox":"Manual or PowerShift auto"},{"name":"1.5 EcoBoost","power_bhp":180,"fuel":"Petrol","gearbox":"Manual or PowerShift auto"},{"name":"1.6","power_bhp":84,"fuel":"Petrol","gearbox":"Manual"},{"name":"1.6","power_bhp":103,"fuel":"Petrol","gearbox":"Manual or auto"},{"name":"1.6 TDCi","power_bhp":113,"fuel":"Diesel","gearbox":"Manual"},{"name":"1.5 TDCi","power_bhp":94,"fuel":"Diesel","gearbox":"Manual"},{"name":"1.5 TDCi","power_bhp":118,"fuel":"Diesel","gearbox":"Manual or PowerShift auto"},{"name":"2.0 TDCi","power_bhp":148,"fuel":"Diesel","gearbox":"Manual or PowerShift auto"}]$rm$::jsonb,
  summary = 'The third-generation Focus is a popular family hatchback, sold as a five-door or estate, with sharp handling and a broad range of EcoBoost petrol and TDCi diesel engines.',
  source_url = 'https://www.autoexpress.co.uk/ford/focus/63833/used-ford-focus-mk3-2011-2018-review'
WHERE make = 'Ford' AND model = 'Focus' AND generation = 'Mk3';

-- Ford Focus ST Mk3 (ST250)  (batch1/ford-focus-st-mk3-(st250).json)
UPDATE public.cars SET
  year_start = 2012,
  year_end = 2018,
  body_type = 'Hatchback',
  engine_options = $rm$[{"name":"2.0 EcoBoost","power_bhp":247,"fuel":"Petrol","gearbox":"6-speed manual"},{"name":"2.0 TDCi","power_bhp":182,"fuel":"Diesel","gearbox":"6-speed manual or PowerShift auto"}]$rm$::jsonb,
  summary = 'The third-generation Focus ST is a five-door family hot hatch, also sold as an estate, with a turbo petrol and, from the 2015 facelift, a diesel option.',
  source_url = 'https://www.autoexpress.co.uk/ford/fiesta/106518/used-ford-focus-st-review'
WHERE make = 'Ford' AND model = 'Focus ST' AND generation = 'Mk3 (ST250)';

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Illuminated sill plate bulbs fail', 'On cars fitted with illuminated sill plates, Auto Express says the bulbs fail too easily, which is likely to annoy owners.', 'editorial', 'https://www.autoexpress.co.uk/ford/fiesta/106518/used-ford-focus-st-review', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Ford' AND c.model = 'Focus ST' AND c.generation = 'Mk3 (ST250)'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Illuminated sill plate bulbs fail');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Water in the high-level brake light', 'Auto Express advises checking that the high-level brake light isn''t full of water, as condensation is a known problem. If you find this, a new light will be needed.', 'editorial', 'https://www.autoexpress.co.uk/ford/fiesta/106518/used-ford-focus-st-review', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Ford' AND c.model = 'Focus ST' AND c.generation = 'Mk3 (ST250)'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Water in the high-level brake light');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Damaged oil sump on diesel STs', 'Diesel Focus STs could suffer a damaged oil sump and resulting leaks caused by an incorrectly calibrated engine control module. Auto Express says a software update in March 2018 fixed it.', 'editorial', 'https://www.autoexpress.co.uk/ford/fiesta/106518/used-ford-focus-st-review', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Ford' AND c.model = 'Focus ST' AND c.generation = 'Mk3 (ST250)'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Damaged oil sump on diesel STs');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Side and knee airbag recall', 'The Mk3 Focus was recalled five times, but the ST was part of just two of those. The first, in September 2017, covered side and knee airbags that might not deploy, and the fix involved new airbags and sensors.', 'editorial', 'https://www.autoexpress.co.uk/ford/fiesta/106518/used-ford-focus-st-review', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Ford' AND c.model = 'Focus ST' AND c.generation = 'Mk3 (ST250)'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Side and knee airbag recall');

-- Ford Transit Custom Mk1  (batch1/ford-transit-custom-mk1.json)
UPDATE public.cars SET
  year_start = 2012,
  year_end = 2023,
  body_type = 'Van',
  engine_options = $rm$[{"name":"2.2 TDCi","power_bhp":null,"fuel":"Diesel","gearbox":"6-speed manual"},{"name":"2.0 EcoBlue","power_bhp":null,"fuel":"Diesel","gearbox":"6-speed manual or SelectShift auto"},{"name":"1.0 EcoBoost PHEV","power_bhp":null,"fuel":"Petrol plug-in hybrid","gearbox":null}]$rm$::jsonb,
  summary = 'Ford''s medium van, launched in 2012 and heavily updated in 2018, and a UK best-seller. Diesels were 2.2 TDCi then 2.0 EcoBlue from 2017, with a plug-in hybrid offered on the later cars; the Mk1 was replaced in early 2023.',
  source_url = 'https://www.rac.co.uk/drive/car-reviews/ford/transit/transit-custom-2013-2018/'
WHERE make = 'Ford' AND model = 'Transit Custom' AND generation = 'Mk1';

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Rusting rear door hinges', 'RAC Drive''s used review tells buyers to look out for rusting rear door hinges on the Transit Custom, alongside other checks such as damaged locks and bent load bay tie-downs.', 'editorial', 'https://www.rac.co.uk/drive/car-reviews/ford/transit/transit-custom-2013-2018/', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Ford' AND c.model = 'Transit Custom' AND c.generation = 'Mk1'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Rusting rear door hinges');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Split CV joint rubber boots', 'Inspect the rubber boots on the outer CV joints for splits. RAC Drive says they wear, and if water gets in the CV joints themselves will wear quickly.', 'editorial', 'https://www.rac.co.uk/drive/car-reviews/ford/transit/transit-custom-2013-2018/', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Ford' AND c.model = 'Transit Custom' AND c.generation = 'Mk1'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Split CV joint rubber boots');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Split intercooler pipe causes whistling', 'On a test drive, listen for whistling during gear changes. RAC Drive links this to the intercooler pipe splitting where it rubs against a nut near the alternator.', 'editorial', 'https://www.rac.co.uk/drive/car-reviews/ford/transit/transit-custom-2013-2018/', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Ford' AND c.model = 'Transit Custom' AND c.generation = 'Mk1'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Split intercooler pipe causes whistling');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Leaking crank oil seal', 'Check underneath for oil leaks. RAC Drive reports that the crank oil seal can let oil escape between the engine and the gearbox.', 'editorial', 'https://www.rac.co.uk/drive/car-reviews/ford/transit/transit-custom-2013-2018/', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Ford' AND c.model = 'Transit Custom' AND c.generation = 'Mk1'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Leaking crank oil seal');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Noisy idler pulleys and belt tensioner', 'On the diesel engine, RAC Drive says there are reports of noisy idler pulleys and of the belt tensioner needing adjustment.', 'editorial', 'https://www.rac.co.uk/drive/car-reviews/ford/transit/transit-custom-2013-2018/', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Ford' AND c.model = 'Transit Custom' AND c.generation = 'Mk1'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Noisy idler pulleys and belt tensioner');

-- Skoda Octavia Mk3  (batch1/skoda-octavia-mk3.json)
UPDATE public.cars SET
  year_start = 2013,
  year_end = 2020,
  body_type = 'Hatchback',
  engine_options = $rm$[{"name":"1.0 TSI","power_bhp":113,"fuel":"Petrol","gearbox":"Manual or DSG auto"},{"name":"1.2 TSI","power_bhp":108,"fuel":"Petrol","gearbox":"Manual or DSG auto"},{"name":"1.5 TSI","power_bhp":148,"fuel":"Petrol","gearbox":"Manual or DSG auto"},{"name":"2.0 TSI","power_bhp":187,"fuel":"Petrol","gearbox":"DSG auto"},{"name":"2.0 TSI (vRS)","power_bhp":242,"fuel":"Petrol","gearbox":"Manual or DSG auto"},{"name":"1.6 TDI","power_bhp":113,"fuel":"Diesel","gearbox":"Manual or DSG auto"},{"name":"2.0 TDI","power_bhp":148,"fuel":"Diesel","gearbox":"Manual or DSG auto"},{"name":"2.0 TDI (vRS)","power_bhp":181,"fuel":"Diesel","gearbox":"Manual or DSG auto"}]$rm$::jsonb,
  summary = 'The third-generation Octavia is a practical family hatchback, closely related to the Golf, known for a very large boot and a wide range of turbo petrol and diesel engines.',
  source_url = 'https://www.autoexpress.co.uk/skoda/octavia/36951/used-skoda-octavia-mk3-2013-2020-review'
WHERE make = 'Skoda' AND model = 'Octavia' AND generation = 'Mk3';

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'DAB radio loses signal', 'Auto Express says the DAB radio can lose signal on the Mk3 Octavia. It seems to be more of a problem on estate models because of how the aerial is arranged.', 'editorial', 'https://www.autoexpress.co.uk/skoda/octavia/36951/used-skoda-octavia-mk3-2013-2020-review', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Skoda' AND c.model = 'Octavia' AND c.generation = 'Mk3'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'DAB radio loses signal');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Water collecting in the front doors', 'Water can build up inside the front doors if the car is left standing. Auto Express says it can then reach the footwells because the seals channel it downwards.', 'editorial', 'https://www.autoexpress.co.uk/skoda/octavia/36951/used-skoda-octavia-mk3-2013-2020-review', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Skoda' AND c.model = 'Octavia' AND c.generation = 'Mk3'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Water collecting in the front doors');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Rear child lock recall', 'The Mk3 Octavia had two recalls. The first, in July 2016, covered cars built between November 2015 and April 2016, where the child locks on the rear doors could disengage and let the doors be opened from inside.', 'editorial', 'https://www.autoexpress.co.uk/skoda/octavia/36951/used-skoda-octavia-mk3-2013-2020-review', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Skoda' AND c.model = 'Octavia' AND c.generation = 'Mk3'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Rear child lock recall');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Rear wheel hub recall', 'In November 2017, some Octavias built that year were recalled over a badly cast rear wheel hub, which could in theory allow a wheel to come off.', 'editorial', 'https://www.autoexpress.co.uk/skoda/octavia/36951/used-skoda-octavia-mk3-2013-2020-review', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Skoda' AND c.model = 'Octavia' AND c.generation = 'Mk3'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Rear wheel hub recall');

-- Vauxhall Astra K  (batch1/vauxhall-astra-k.json)
UPDATE public.cars SET
  year_start = 2015,
  year_end = 2021,
  body_type = 'Hatchback',
  engine_options = $rm$[{"name":"1.4","power_bhp":99,"fuel":"Petrol","gearbox":"Manual"},{"name":"1.0 Turbo","power_bhp":104,"fuel":"Petrol","gearbox":"Manual or auto"},{"name":"1.4 Turbo","power_bhp":124,"fuel":"Petrol","gearbox":"Manual"},{"name":"1.4 Turbo","power_bhp":148,"fuel":"Petrol","gearbox":"Manual or auto"},{"name":"1.6 Turbo","power_bhp":197,"fuel":"Petrol","gearbox":"Manual"},{"name":"1.2 Turbo","power_bhp":108,"fuel":"Petrol","gearbox":"Manual"},{"name":"1.2 Turbo","power_bhp":128,"fuel":"Petrol","gearbox":"Manual"},{"name":"1.2 Turbo","power_bhp":143,"fuel":"Petrol","gearbox":"Manual or auto"},{"name":"1.6 CDTi","power_bhp":109,"fuel":"Diesel","gearbox":"Manual"},{"name":"1.6 CDTi","power_bhp":134,"fuel":"Diesel","gearbox":"Manual or auto"},{"name":"1.6 CDTi BiTurbo","power_bhp":158,"fuel":"Diesel","gearbox":"Manual"},{"name":"1.5 Turbo D","power_bhp":104,"fuel":"Diesel","gearbox":"6-speed manual or 9-speed auto"},{"name":"1.5 Turbo D","power_bhp":120,"fuel":"Diesel","gearbox":"6-speed manual or 9-speed auto"}]$rm$::jsonb,
  summary = 'The seventh-generation Astra, known as the Astra K, reached UK showrooms in October 2015. It''s a roomy, affordable family hatch with small turbo petrols and CDTi or Turbo D diesels.',
  source_url = 'https://www.autoexpress.co.uk/vauxhall/astra/86774/used-vauxhall-astra-review'
WHERE make = 'Vauxhall' AND model = 'Astra' AND generation = 'K';

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Piston ring failure on early petrols (Mk7)', 'Some early 2015-on Astra K petrol engines suffered piston ring failure. Auto Express says using Dexos 2 spec oil rather than Dexos 1 is key to avoiding it, so check the service records.', 'editorial', 'https://www.autoexpress.co.uk/vauxhall/astra/86774/used-vauxhall-astra-review', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Vauxhall' AND c.model = 'Astra' AND c.generation = 'K'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Piston ring failure on early petrols (Mk7)');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Fuel gauge under-reading (Mk7)', 'The fuel gauge on early Astra Ks could read lower than the actual level. Software updates should have sorted most cars by now.', 'editorial', 'https://www.autoexpress.co.uk/vauxhall/astra/86774/used-vauxhall-astra-review', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Vauxhall' AND c.model = 'Astra' AND c.generation = 'K'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Fuel gauge under-reading (Mk7)');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, '1.4 turbo flat spot (Mk7)', 'The 1.4 turbo petrol can hesitate around 3,000rpm, particularly under load.', 'editorial', 'https://www.autoexpress.co.uk/vauxhall/astra/86774/used-vauxhall-astra-review', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Vauxhall' AND c.model = 'Astra' AND c.generation = 'K'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = '1.4 turbo flat spot (Mk7)');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Worn clutches and noisy front suspension (Mk7)', 'Auto Express says clutches worn out at low mileage and noisy front suspension are worryingly common on the Mk7.', 'editorial', 'https://www.autoexpress.co.uk/vauxhall/astra/86774/used-vauxhall-astra-review', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Vauxhall' AND c.model = 'Astra' AND c.generation = 'K'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Worn clutches and noisy front suspension (Mk7)');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Braking and airbag recalls (Mk7)', 'The Astra K has been recalled four times, including a December 2018 campaign covering over 37,000 cars for braking faults, plus recalls for airbags and poorly welded seat frames.', 'editorial', 'https://www.autoexpress.co.uk/vauxhall/astra/86774/used-vauxhall-astra-review', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Vauxhall' AND c.model = 'Astra' AND c.generation = 'K'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Braking and airbag recalls (Mk7)');

-- Vauxhall Astra VXR Mk5 (H)  (batch1/vauxhall-astra-vxr-mk5-(h).json)
UPDATE public.cars SET
  year_start = 2005,
  year_end = 2010,
  body_type = 'Hatchback',
  engine_options = $rm$[{"name":"2.0 Turbo Z20LEH","power_bhp":237,"fuel":"Petrol","gearbox":"6-speed manual"}]$rm$::jsonb,
  summary = 'The hot version of the Mk5 Astra, a 237bhp turbocharged three-door with front-wheel drive and a six-speed manual, known for strong performance and noticeable torque steer.',
  source_url = 'https://www.autocar.co.uk/car-news/used-cars/used-car-buying-guide-vauxhall-astra-vxr'
WHERE make = 'Vauxhall' AND model = 'Astra VXR' AND generation = 'Mk5 (H)';

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Worn valve stem seals', 'Autocar''s used buying guide says the valve stem seals are a weak spot on the Mk5 Astra VXR. Check for smoke on a cold start, at idle and when blipping the throttle, and be wary if the hydraulic tappets are ticking.', 'editorial', 'https://www.autocar.co.uk/car-news/used-cars/used-car-buying-guide-vauxhall-astra-vxr', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Vauxhall' AND c.model = 'Astra VXR' AND c.generation = 'Mk5 (H)'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Worn valve stem seals');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'K04 turbocharger wear', 'Autocar warns that neglected servicing can ruin the Borg Warner K04 turbo. Watch for smoke as boost builds or drops away, and listen for noise from the turbo bearings. A gobbling sound when off boost may mean the turbo''s vacuum hoses have come loose or perished. Autocar puts a new turbo at around £750 supplied and fitted, or about £200 if only the actuator needs replacing.', 'editorial', 'https://www.autocar.co.uk/car-news/used-cars/used-car-buying-guide-vauxhall-astra-vxr', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Vauxhall' AND c.model = 'Astra VXR' AND c.generation = 'Mk5 (H)'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'K04 turbocharger wear');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Weak M32 gearbox bearings', 'The six-speed M32 gearbox is described as a weak point, with the first and sixth gear bearings notoriously weak. A failing gearbox will pop out of gear and the gearlever will have some play. Autocar suggests changing the gearbox oil every year to help it last.', 'editorial', 'https://www.autocar.co.uk/car-news/used-cars/used-car-buying-guide-vauxhall-astra-vxr', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Vauxhall' AND c.model = 'Astra VXR' AND c.generation = 'Mk5 (H)'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Weak M32 gearbox bearings');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Perished plastic suspension drop links', 'Autocar notes the standard drop links are plastic and perish. It suggests replacing them with metal items.', 'editorial', 'https://www.autocar.co.uk/car-news/used-cars/used-car-buying-guide-vauxhall-astra-vxr', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Vauxhall' AND c.model = 'Astra VXR' AND c.generation = 'Mk5 (H)'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Perished plastic suspension drop links');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Loose front bumper and rear arch rust', 'The front bumper can pull away where it joins the wings. Autocar also advises looking at the rear wheel arches for surface rust that starts from stone chips, and checking panel gaps and paint finish for signs of earlier repairs.', 'editorial', 'https://www.autocar.co.uk/car-news/used-cars/used-car-buying-guide-vauxhall-astra-vxr', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Vauxhall' AND c.model = 'Astra VXR' AND c.generation = 'Mk5 (H)'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Loose front bumper and rear arch rust');

-- Vauxhall Corsa E  (batch1/vauxhall-corsa-e.json)
UPDATE public.cars SET
  year_start = 2014,
  year_end = 2019,
  body_type = 'Hatchback',
  engine_options = $rm$[{"name":"1.2","power_bhp":69,"fuel":"Petrol","gearbox":"Manual"},{"name":"1.4","power_bhp":89,"fuel":"Petrol","gearbox":"Manual or Easytronic auto"},{"name":"1.4 Turbo","power_bhp":99,"fuel":"Petrol","gearbox":"Manual"},{"name":"1.0 Turbo","power_bhp":89,"fuel":"Petrol","gearbox":"Manual"},{"name":"1.0 Turbo","power_bhp":114,"fuel":"Petrol","gearbox":"Manual"},{"name":"1.3 CDTi","power_bhp":74,"fuel":"Diesel","gearbox":"Manual"},{"name":"1.3 CDTi","power_bhp":94,"fuel":"Diesel","gearbox":"Manual"}]$rm$::jsonb,
  summary = 'Vauxhall''s fourth-generation Corsa, sold in the UK from October 2014, a common first car with a choice of small petrols, including 1.0 and 1.4 turbos, plus a 1.3-litre diesel.',
  source_url = 'https://www.autoexpress.co.uk/vauxhall/corsa/61015/used-vauxhall-corsa-mk4-2014-2020-review'
WHERE make = 'Vauxhall' AND model = 'Corsa' AND generation = 'E';

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Easytronic automated gearbox', 'Auto Express says the Easytronic automated manual gearbox isn''t well liked and is less reliable than the manual. It''s slow and jerky to change gear, and the review suggests avoiding it.', 'editorial', 'https://www.autoexpress.co.uk/vauxhall/corsa/61015/used-vauxhall-corsa-mk4-2014-2020-review', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Vauxhall' AND c.model = 'Corsa' AND c.generation = 'E'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Easytronic automated gearbox');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Unreliable music streaming over USB', 'Some owners have had problems streaming music from their phones through a USB cable. Auto Express says Bluetooth is reportedly more reliable.', 'editorial', 'https://www.autoexpress.co.uk/vauxhall/corsa/61015/used-vauxhall-corsa-mk4-2014-2020-review', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Vauxhall' AND c.model = 'Corsa' AND c.generation = 'E'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Unreliable music streaming over USB');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Steering recalls', 'This generation of Corsa was recalled seven times. The first, in August 2015, was for faulty steering racks, a second in December 2015 covered a faulty joint between the steering and suspension, and a third in February 2017 was for poorly made steering racks.', 'editorial', 'https://www.autoexpress.co.uk/vauxhall/corsa/61015/used-vauxhall-corsa-mk4-2014-2020-review', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Vauxhall' AND c.model = 'Corsa' AND c.generation = 'E'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Steering recalls');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Curtain airbag and handbrake recalls', 'Faulty curtain airbags led to a recall in March 2017, and handbrake failures caused another that same month, where in some cases the handbrake lever had a faulty ratchet.', 'editorial', 'https://www.autoexpress.co.uk/vauxhall/corsa/61015/used-vauxhall-corsa-mk4-2014-2020-review', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Vauxhall' AND c.model = 'Corsa' AND c.generation = 'E'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Curtain airbag and handbrake recalls');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Bonnet and lambda sensor recalls', 'In October 2018 cars were recalled because the bonnet could open while driving. In April 2019 almost 54,000 cars were recalled for a faulty lambda sensor that caused higher exhaust emissions.', 'editorial', 'https://www.autoexpress.co.uk/vauxhall/corsa/61015/used-vauxhall-corsa-mk4-2014-2020-review', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Vauxhall' AND c.model = 'Corsa' AND c.generation = 'E'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Bonnet and lambda sensor recalls');

-- Volkswagen E-Golf All years  (batch1/volkswagen-e-golf-all-years.json)
UPDATE public.cars SET
  year_start = 2014,
  year_end = 2020,
  body_type = 'Hatchback',
  engine_options = $rm$[{"name":"Electric motor (pre-facelift)","power_bhp":113,"fuel":"Electric","gearbox":"Automatic"},{"name":"Electric motor (03/17 on)","power_bhp":133,"fuel":"Electric","gearbox":"Automatic"}]$rm$::jsonb,
  summary = 'The all-electric version of the Mk7 Golf, sold from 2014 to 2020. A 2017 facelift brought a bigger battery and, according to What Car, raised the claimed range from 124 to 186 miles.',
  source_url = 'https://www.whatcar.com/volkswagen/e-golf/hatchback/used-review/n17990'
WHERE make = 'Volkswagen' AND model = 'E-Golf' AND generation = 'All years';

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Golf-wide recalls that may affect the e-Golf', 'What Car says three recalls issued for the standard Golf of this period could also affect the e-Golf. They covered a control unit programming issue that could stop a failed light being shown on the dash, rear child locks that could disengage, and front wheel bearing housings that could fracture. Check any recall work has been done.', 'editorial', 'https://www.whatcar.com/volkswagen/e-golf/hatchback/used-review/n17990/reliability', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Volkswagen' AND c.model = 'E-Golf' AND c.generation = 'All years'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Golf-wide recalls that may affect the e-Golf');

-- Volkswagen Golf GTI Mk7  (batch1/volkswagen-golf-gti-mk7.json)
UPDATE public.cars SET
  year_start = 2013,
  year_end = 2020,
  body_type = 'Hatchback',
  engine_options = $rm$[{"name":"2.0 TSI (GTI)","power_bhp":217,"fuel":"Petrol","gearbox":"6-speed manual or DSG"},{"name":"2.0 TSI (GTI Performance)","power_bhp":227,"fuel":"Petrol","gearbox":"6-speed manual or DSG"}]$rm$::jsonb,
  summary = 'The seventh-generation Golf GTI, launched in 2013 with a 2.0-litre turbo petrol in standard or Performance form and a choice of manual or DSG gearbox, widely seen as the hot hatch all-rounder.',
  source_url = 'https://evo.co.uk/volkswagen/golf-gti/14591/used-vw-golf-gti-mk7-2013-2020-review-still-the-best-hot-hatch-all'
WHERE make = 'Volkswagen' AND model = 'Golf GTI' AND generation = 'Mk7';

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Creaks, rattles and leaking sunroof', 'evo says older Mk7 GTIs have picked up something of a name for rattles and creaks coming from the door panels and the sunroof, and the sunroof can leak too.', 'editorial', 'https://evo.co.uk/volkswagen/golf-gti/14591/used-vw-golf-gti-mk7-2013-2020-review-still-the-best-hot-hatch-all', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Volkswagen' AND c.model = 'Golf GTI' AND c.generation = 'Mk7'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Creaks, rattles and leaking sunroof');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Turbo failures and oil consumption', 'evo reports failed turbos on earlier Mk7 GTIs, and says all versions of the 2.0-litre turbo engine use some oil, so keep an eye on the level between services. Listen out for any odd noises from the engine.', 'editorial', 'https://evo.co.uk/volkswagen/golf-gti/14591/used-vw-golf-gti-mk7-2013-2020-review-still-the-best-hot-hatch-all', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Volkswagen' AND c.model = 'Golf GTI' AND c.generation = 'Mk7'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Turbo failures and oil consumption');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Coolant leaks from water pump or thermostat', 'With the bonnet open, evo advises looking for coolant leaks, particularly from the water pump and the thermostat housing.', 'editorial', 'https://evo.co.uk/volkswagen/golf-gti/14591/used-vw-golf-gti-mk7-2013-2020-review-still-the-best-hot-hatch-all', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Volkswagen' AND c.model = 'Golf GTI' AND c.generation = 'Mk7'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Coolant leaks from water pump or thermostat');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Failed heater matrix', 'Wet carpets in the footwells may mean the heater matrix has failed, and evo says replacing it takes a long time.', 'editorial', 'https://evo.co.uk/volkswagen/golf-gti/14591/used-vw-golf-gti-mk7-2013-2020-review-still-the-best-hot-hatch-all', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Volkswagen' AND c.model = 'Golf GTI' AND c.generation = 'Mk7'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Failed heater matrix');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'DSG oil and filter changes', 'On a DSG car, evo says to check whether the oil and filter have been changed: every 40,000 miles on earlier cars and every 80,000 miles on the post-facelift Mk7.5.', 'editorial', 'https://evo.co.uk/volkswagen/golf-gti/14591/used-vw-golf-gti-mk7-2013-2020-review-still-the-best-hot-hatch-all', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Volkswagen' AND c.model = 'Golf GTI' AND c.generation = 'Mk7'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'DSG oil and filter changes');

-- Volkswagen Golf Mk7  (batch1/volkswagen-golf-mk7.json)  [car info only]
UPDATE public.cars SET
  year_start = 2012,
  year_end = 2020,
  body_type = 'Hatchback',
  engine_options = $rm$[{"name":"1.0 TSI","power_bhp":109,"fuel":"Petrol","gearbox":"Manual or DSG auto"},{"name":"1.2 TSI","power_bhp":103,"fuel":"Petrol","gearbox":"Manual or DSG auto"},{"name":"1.4 TSI","power_bhp":123,"fuel":"Petrol","gearbox":"Manual or DSG auto"},{"name":"1.4 TSI","power_bhp":147,"fuel":"Petrol","gearbox":"Manual or DSG auto"},{"name":"1.5 TSI EVO","power_bhp":128,"fuel":"Petrol","gearbox":"Manual or DSG auto"},{"name":"1.5 TSI EVO","power_bhp":148,"fuel":"Petrol","gearbox":"Manual or DSG auto"},{"name":"1.6 TDI","power_bhp":114,"fuel":"Diesel","gearbox":"Manual or DSG auto"},{"name":"2.0 TDI","power_bhp":148,"fuel":"Diesel","gearbox":"Manual or DSG auto"},{"name":"2.0 TDI (GTD)","power_bhp":181,"fuel":"Diesel","gearbox":"Manual or DSG auto"},{"name":"1.4 TSI GTE","power_bhp":201,"fuel":"Petrol plug-in hybrid","gearbox":"DSG auto"}]$rm$::jsonb,
  summary = 'The seventh-generation Golf, the benchmark family hatchback, sold with a wide choice of TSI petrol and TDI diesel engines plus the plug-in hybrid GTE, and facelifted in 2017 as the Mk7.5.',
  source_url = 'https://www.autoexpress.co.uk/volkswagen/golf/61003/used-volkswagen-golf-mk7-2013-2019-review'
WHERE make = 'Volkswagen' AND model = 'Golf' AND generation = 'Mk7';

-- Volkswagen Polo Mk5 (6R)  (batch1/volkswagen-polo-mk5-(6r).json)
UPDATE public.cars SET
  year_start = 2009,
  year_end = 2017,
  body_type = 'Hatchback',
  engine_options = $rm$[{"name":"1.2","power_bhp":59,"fuel":"Petrol","gearbox":"Manual"},{"name":"1.2","power_bhp":69,"fuel":"Petrol","gearbox":"Manual"},{"name":"1.0","power_bhp":59,"fuel":"Petrol","gearbox":"Manual"},{"name":"1.0","power_bhp":74,"fuel":"Petrol","gearbox":"Manual"},{"name":"1.2 TSI","power_bhp":89,"fuel":"Petrol","gearbox":"Manual or DSG auto"},{"name":"1.2 TSI","power_bhp":108,"fuel":"Petrol","gearbox":"Manual or DSG auto"},{"name":"1.4 TSI","power_bhp":138,"fuel":"Petrol","gearbox":"Manual or DSG auto"},{"name":"1.4 TDI","power_bhp":74,"fuel":"Diesel","gearbox":"Manual"},{"name":"1.4 TDI","power_bhp":89,"fuel":"Diesel","gearbox":"Manual"},{"name":"1.6 TDI","power_bhp":88,"fuel":"Diesel","gearbox":"Manual"}]$rm$::jsonb,
  summary = 'The fifth-generation Polo (2009-2017) felt more like a baby Golf, with solid build and a big-car feel. A 2014 facelift swapped the 1.2 petrol for newer 1.0-litre engines.',
  source_url = 'https://www.whatcar.com/volkswagen/polo/hatchback/used-review/n722'
WHERE make = 'Volkswagen' AND model = 'Polo' AND generation = 'Mk5 (6R)';

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Clogged diesel particulate filter (Mk5)', 'On the 2009-2017 Mk5 Polo, the exhaust particulate filter on diesels can block up if the car mostly does short, low-mileage trips. Auto Express suggests a petrol if you don''t cover many miles.', 'editorial', 'https://www.autoexpress.co.uk/volkswagen/polo/356660/used-volkswagen-polo-mk5-2009-2017-problems-recalls', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Volkswagen' AND c.model = 'Polo' AND c.generation = 'Mk5 (6R)'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Clogged diesel particulate filter (Mk5)');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Heat-damaged headlight lenses (Mk5)', 'Some Mk5 owners have found the headlight lenses damaged by heat from the daytime running lights being left on for long periods. Inspect the lenses closely.', 'editorial', 'https://www.autoexpress.co.uk/volkswagen/polo/356660/used-volkswagen-polo-mk5-2009-2017-problems-recalls', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Volkswagen' AND c.model = 'Polo' AND c.generation = 'Mk5 (6R)'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Heat-damaged headlight lenses (Mk5)');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Fast-wearing or warped brake discs (Mk5)', 'Auto Express reports some Mk5 Polos wear through brake discs quickly. Feel for juddering through the pedal or steering when braking, which points to warped or worn discs.', 'editorial', 'https://www.autoexpress.co.uk/volkswagen/polo/356660/used-volkswagen-polo-mk5-2009-2017-problems-recalls', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Volkswagen' AND c.model = 'Polo' AND c.generation = 'Mk5 (6R)'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Fast-wearing or warped brake discs (Mk5)');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Fuel filter and seat recalls (Mk5)', 'The Mk5 had five recalls, including a December 2014 campaign for a cracked filter that could leak fuel and an August 2015 one for front seats that could fail in a crash. The 1.6 TDI was also part of the VW diesel emissions recall.', 'editorial', 'https://www.autoexpress.co.uk/volkswagen/polo/356660/used-volkswagen-polo-mk5-2009-2017-problems-recalls', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Volkswagen' AND c.model = 'Polo' AND c.generation = 'Mk5 (6R)'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Fuel filter and seat recalls (Mk5)');

-- Safety check: abort (roll back) if any page did not match exactly one existing car.
DO $chk$
DECLARE missing text;
BEGIN
  SELECT string_agg(v.make || ' ' || v.model || ' ' || v.generation, ', ') INTO missing
  FROM (VALUES
    ('Ford', 'Fiesta', 'Mk7'),
    ('Ford', 'Fiesta ST', 'Mk7 (ST180)'),
    ('Ford', 'Focus', 'Mk3'),
    ('Ford', 'Focus ST', 'Mk3 (ST250)'),
    ('Ford', 'Transit Custom', 'Mk1'),
    ('Skoda', 'Octavia', 'Mk3'),
    ('Vauxhall', 'Astra', 'K'),
    ('Vauxhall', 'Astra VXR', 'Mk5 (H)'),
    ('Vauxhall', 'Corsa', 'E'),
    ('Volkswagen', 'E-Golf', 'All years'),
    ('Volkswagen', 'Golf GTI', 'Mk7'),
    ('Volkswagen', 'Golf', 'Mk7'),
    ('Volkswagen', 'Polo', 'Mk5 (6R)')
  ) AS v(make, model, generation)
  WHERE (SELECT count(*) FROM public.cars c WHERE c.make = v.make AND c.model = v.model AND c.generation = v.generation) <> 1;
  IF missing IS NOT NULL THEN RAISE EXCEPTION 'Car page not found exactly once: %', missing; END IF;
END
$chk$;

COMMIT;

-- ===================== batch2 =====================
-- RevMate Browse Cars fill-in: batch2
-- Updates car info on 12 EXISTING car pages and adds up to 51 editorial faults.
-- UPDATE-only on cars (no new cars, status untouched). Faults are only inserted, never updated or deleted;
-- a fault is skipped if that car already has a fault with the same title. Safe to run twice.
-- Pages that are car-info only (existing faults untouched): Fiesta Mk7, Focus Mk3, Golf Mk7, Qashqai J11.
-- Generated from browse-fill/batch2/*.json on 16 Dec 2026. Run as a whole.

BEGIN;

-- Audi A3 8V  (batch2/audi-a3-8v.json)
UPDATE public.cars SET
  year_start = 2012,
  year_end = 2020,
  body_type = 'Hatchback',
  engine_options = $rm$[{"name":"1.0 TFSI","power_bhp":113,"fuel":"Petrol","gearbox":"Manual or S tronic auto"},{"name":"1.2 TFSI","power_bhp":108,"fuel":"Petrol","gearbox":"Manual or S tronic auto"},{"name":"1.4 TFSI","power_bhp":123,"fuel":"Petrol","gearbox":"Manual or S tronic auto"},{"name":"1.4 TFSI","power_bhp":138,"fuel":"Petrol","gearbox":"Manual or S tronic auto"},{"name":"1.4 / 1.5 TFSI","power_bhp":147,"fuel":"Petrol","gearbox":"Manual or S tronic auto"},{"name":"1.8 TFSI","power_bhp":177,"fuel":"Petrol","gearbox":"Manual or S tronic auto"},{"name":"2.0 TFSI","power_bhp":187,"fuel":"Petrol","gearbox":"Manual or S tronic auto"},{"name":"1.6 TDI","power_bhp":108,"fuel":"Diesel","gearbox":"Manual or S tronic auto"},{"name":"2.0 TDI","power_bhp":147,"fuel":"Diesel","gearbox":"Manual or S tronic auto"},{"name":"2.0 TDI","power_bhp":181,"fuel":"Diesel","gearbox":"Manual or S tronic auto"}]$rm$::jsonb,
  summary = 'The third-generation A3 (8V), sold as a three-door, five-door Sportback, saloon or cabriolet, is a premium hatch built on the Golf platform with a wide range of TFSI petrol and TDI diesel engines.',
  source_url = 'https://www.autoexpress.co.uk/audi/a3/36947/used-audi-a3-mk3-2012-2020-review'
WHERE make = 'Audi' AND model = 'A3' AND generation = '8V';

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, '1.4 TFSI wastegate rattle (Mk3)', 'Some early Mk3 (2012-2020) 1.4 TFSI engines rattle under acceleration because the wastegate actuator rod vibrates.', 'editorial', 'https://www.autoexpress.co.uk/audi/a3/36947/used-audi-a3-mk3-2012-2020-review', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Audi' AND c.model = 'A3' AND c.generation = '8V'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = '1.4 TFSI wastegate rattle (Mk3)');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Leaking water pump (Mk3)', 'Some Mk3 owners have had water pumps leak, causing the coolant level to drop. Look for puddles under the car.', 'editorial', 'https://www.autoexpress.co.uk/audi/a3/36947/used-audi-a3-mk3-2012-2020-review', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Audi' AND c.model = 'A3' AND c.generation = '8V'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Leaking water pump (Mk3)');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Creaking pop-up MMI screen (Mk3)', 'The Mk3''s retractable infotainment screen can creak as it slides out of the dash. The mechanism may need lubricating or replacing.', 'editorial', 'https://www.autoexpress.co.uk/audi/a3/36947/used-audi-a3-mk3-2012-2020-review', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Audi' AND c.model = 'A3' AND c.generation = '8V'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Creaking pop-up MMI screen (Mk3)');

-- Audi A4 B8  (batch2/audi-a4-b8.json)
UPDATE public.cars SET
  year_start = 2008,
  year_end = 2015,
  body_type = 'Saloon',
  engine_options = $rm$[{"name":"1.8 TFSI","power_bhp":118,"fuel":"Petrol","gearbox":"Manual"},{"name":"1.8 TFSI","power_bhp":157,"fuel":"Petrol","gearbox":"Manual or CVT auto"},{"name":"1.8 TFSI","power_bhp":167,"fuel":"Petrol","gearbox":"Manual or CVT auto"},{"name":"2.0 TFSI","power_bhp":208,"fuel":"Petrol","gearbox":"Manual, CVT or S tronic auto"},{"name":"3.2 FSI","power_bhp":261,"fuel":"Petrol","gearbox":"Manual or auto"},{"name":"2.0 TDI","power_bhp":118,"fuel":"Diesel","gearbox":"Manual"},{"name":"2.0 TDI","power_bhp":140,"fuel":"Diesel","gearbox":"Manual or auto"},{"name":"2.0 TDI","power_bhp":167,"fuel":"Diesel","gearbox":"Manual"},{"name":"2.0 TDI","power_bhp":174,"fuel":"Diesel","gearbox":"Manual or auto"},{"name":"2.7 TDI","power_bhp":187,"fuel":"Diesel","gearbox":"CVT auto"},{"name":"3.0 TDI","power_bhp":237,"fuel":"Diesel","gearbox":"Manual or S tronic auto"}]$rm$::jsonb,
  summary = 'The fourth-generation A4 (B8) saloon arrived in February 2008, with the Avant estate following that June, and was facelifted in 2012. It''s an executive car with a choice of TFSI petrol and TDI diesel engines, manual, CVT or S tronic gearboxes.',
  source_url = 'https://www.autoexpress.co.uk/audi/a4/355831/used-audi-a4-review/used-audi-a4-mk4-review'
WHERE make = 'Audi' AND model = 'A4' AND generation = 'B8';

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'High oil consumption', 'Auto Express says some A4 Mk4 engines use a lot of oil, particularly the four-cylinder versions, which can get through as much as a litre every 1,000 miles. Check the oil level when viewing.', 'editorial', 'https://www.autoexpress.co.uk/audi/a4/355831/used-audi-a4-review/used-audi-a4-mk4-review', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Audi' AND c.model = 'A4' AND c.generation = 'B8'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'High oil consumption');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Costly xenon headlights', 'Many of these A4s have xenon headlights, which are standard on S line models. Auto Express warns that replacements are expensive, so check the lights are in good order.', 'editorial', 'https://www.autoexpress.co.uk/audi/a4/355831/used-audi-a4-review/used-audi-a4-mk4-review', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Audi' AND c.model = 'A4' AND c.generation = 'B8'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Costly xenon headlights');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Brake servo recall', 'The A4 Mk4 had three recalls. The first, in October 2014, affected some cars built between January 2012 and August 2014, where servo problems could lead to a loss of braking assistance.', 'editorial', 'https://www.autoexpress.co.uk/audi/a4/355831/used-audi-a4-review/used-audi-a4-mk4-review', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Audi' AND c.model = 'A4' AND c.generation = 'B8'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Brake servo recall');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Airbag and 3.0 TDI fuel leak recalls', 'Some A4s built between November 2011 and October 2014 were recalled over airbags that might not inflate correctly. A further recall in April 2015 covered 3.0 TDI versions built between April 2011 and April 2012 that could suffer fuel leaks.', 'editorial', 'https://www.autoexpress.co.uk/audi/a4/355831/used-audi-a4-review/used-audi-a4-mk4-review', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Audi' AND c.model = 'A4' AND c.generation = 'B8'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Airbag and 3.0 TDI fuel leak recalls');

-- Audi RS3 All years  (batch2/audi-rs3-all-years.json)
UPDATE public.cars SET
  year_start = 2011,
  year_end = NULL,
  body_type = 'Hatchback',
  engine_options = $rm$[{"name":"2.5 TFSI five-cylinder (1st gen, 2011-13)","power_bhp":335,"fuel":"Petrol","gearbox":"7-speed S tronic auto"},{"name":"2.5 TFSI five-cylinder (2nd gen, 2015-17)","power_bhp":362,"fuel":"Petrol","gearbox":"7-speed S tronic auto"},{"name":"2.5 TFSI five-cylinder (2nd gen facelift, 2017-21)","power_bhp":395,"fuel":"Petrol","gearbox":"7-speed S tronic auto"},{"name":"2.5 TFSI five-cylinder (current, 2022-on)","power_bhp":394,"fuel":"Petrol","gearbox":"S tronic auto"}]$rm$::jsonb,
  summary = 'Audi''s smallest RS model, a four-wheel-drive performance hatch (and, from 2017, saloon) powered by a turbocharged 2.5-litre five-cylinder engine. The first UK cars arrived in 2011-12, and the model is still sold new.',
  source_url = 'https://www.autoexpress.co.uk/audi/rs3/105775/used-audi-rs-3-review'
WHERE make = 'Audi' AND model = 'RS3' AND generation = 'All years';

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Ignition coil problems (2011-12 RS3)', 'Autocar''s used buying guide for the 2011-12 RS3 says the ignition coils can be troublesome. It advises replacing all five together so they have equal resistance.', 'editorial', 'https://www.autocar.co.uk/car-news/used-cars-used-car-buying-guides/used-car-buying-guide-audi-rs3', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Audi' AND c.model = 'RS3' AND c.generation = 'All years'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Ignition coil problems (2011-12 RS3)');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Timing chain and tensioner wear (2011-12 RS3)', 'Autocar warns about variable servicing histories on the 2011-12 RS3 and says 10,000-mile oil changes are best for the life of the timing chain and tensioner. Rattling on start-up is an early warning sign.', 'editorial', 'https://www.autocar.co.uk/car-news/used-cars-used-car-buying-guides/used-car-buying-guide-audi-rs3', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Audi' AND c.model = 'RS3' AND c.generation = 'All years'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Timing chain and tensioner wear (2011-12 RS3)');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Haldex four-wheel-drive faults (2011-12 RS3)', 'Autocar says to check whether the car had an update to the Haldex four-wheel-drive system after propshaft failures during launch. A flashing traction light, wheelspin and reduced power when accelerating hard on a slippery surface suggest the Haldex isn''t working.', 'editorial', 'https://www.autocar.co.uk/car-news/used-cars-used-car-buying-guides/used-car-buying-guide-audi-rs3', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Audi' AND c.model = 'RS3' AND c.generation = 'All years'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Haldex four-wheel-drive faults (2011-12 RS3)');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Squeaky brakes campaign (2011-12 RS3)', 'Autocar notes there was a campaign to fix squeaky brakes on the 2011-12 RS3, with the cure being Copaslip or, if needed, new discs and pads.', 'editorial', 'https://www.autocar.co.uk/car-news/used-cars-used-car-buying-guides/used-car-buying-guide-audi-rs3', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Audi' AND c.model = 'RS3' AND c.generation = 'All years'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Squeaky brakes campaign (2011-12 RS3)');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Expensive engine problems and electrical faults (2015-20 RS3)', 'What Car says reported problems with the 2015-20 RS3 are few, but there are one or two reports of very expensive engine issues, so buy one with a full service history. Other issues centre on non-engine electrics.', 'editorial', 'https://www.whatcar.com/audi/rs3/hatchback/used-review/n18165/reliability', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Audi' AND c.model = 'RS3' AND c.generation = 'All years'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Expensive engine problems and electrical faults (2015-20 RS3)');

-- BMW 1 Series F20  (batch2/bmw-1-series-f20.json)
UPDATE public.cars SET
  year_start = 2011,
  year_end = 2019,
  body_type = 'Hatchback',
  engine_options = $rm$[{"name":"114i","power_bhp":100,"fuel":"Petrol","gearbox":"Manual or auto"},{"name":"118i","power_bhp":134,"fuel":"Petrol","gearbox":"Manual or auto"},{"name":"120i","power_bhp":181,"fuel":"Petrol","gearbox":"Manual or auto"},{"name":"125i","power_bhp":214,"fuel":"Petrol","gearbox":"Manual or auto"},{"name":"M135i","power_bhp":315,"fuel":"Petrol","gearbox":"Manual or auto"},{"name":"M140i","power_bhp":335,"fuel":"Petrol","gearbox":"Manual or auto"},{"name":"114d","power_bhp":93,"fuel":"Diesel","gearbox":"Manual or auto"},{"name":"116d","power_bhp":114,"fuel":"Diesel","gearbox":"Manual or auto"},{"name":"118d","power_bhp":141,"fuel":"Diesel","gearbox":null},{"name":"120d","power_bhp":188,"fuel":"Diesel","gearbox":null}]$rm$::jsonb,
  summary = 'The second-generation BMW 1 Series (F20), a rear-wheel-drive premium hatch sold from 2011 to 2019 and facelifted in 2015, with turbo petrol engines up to the six-cylinder M135i and M140i, plus diesel options.',
  source_url = 'https://www.autoexpress.co.uk/bmw/1-series/66204/used-bmw-1-series-mk2-2011-2019-review'
WHERE make = 'BMW' AND model = '1 Series' AND generation = 'F20';

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Blocked bulkhead drains (Mk2)', 'On the 2011-2019 Mk2, leaves can block the drains in the bulkhead, letting water reach the electrics and damage them. Check the drains are clear.', 'editorial', 'https://www.autoexpress.co.uk/bmw/1-series/66204/used-bmw-1-series-mk2-2011-2019-review', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'BMW' AND c.model = '1 Series' AND c.generation = 'F20'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Blocked bulkhead drains (Mk2)');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Misting headlights (Mk2)', 'Mk2 headlights are prone to misting up. Auto Express says they''re vented, so moisture should clear eventually.', 'editorial', 'https://www.autoexpress.co.uk/bmw/1-series/66204/used-bmw-1-series-mk2-2011-2019-review', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'BMW' AND c.model = '1 Series' AND c.generation = 'F20'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Misting headlights (Mk2)');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Rattling front doors (Mk2)', 'The front doors can rattle. Lubricating the seals may help, but a dealer strip-down is usually needed.', 'editorial', 'https://www.autoexpress.co.uk/bmw/1-series/66204/used-bmw-1-series-mk2-2011-2019-review', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'BMW' AND c.model = '1 Series' AND c.generation = 'F20'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Rattling front doors (Mk2)');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Knocking rear suspension (Mk2)', 'Several Mk2s have had knocking from the rear suspension caused by faulty dampers and/or mounting bushes.', 'editorial', 'https://www.autoexpress.co.uk/bmw/1-series/66204/used-bmw-1-series-mk2-2011-2019-review', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'BMW' AND c.model = '1 Series' AND c.generation = 'F20'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Knocking rear suspension (Mk2)');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Fuel pump and power steering recalls (Mk2)', 'Mk2 recalls included a 2015 fuel pump fault that could stop the car starting or make it cut out, and a 2016 campaign for electric power steering failure.', 'editorial', 'https://www.autoexpress.co.uk/bmw/1-series/66204/used-bmw-1-series-mk2-2011-2019-review', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'BMW' AND c.model = '1 Series' AND c.generation = 'F20'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Fuel pump and power steering recalls (Mk2)');

-- BMW 3 Series F30  (batch2/bmw-3-series-f30.json)
UPDATE public.cars SET
  year_start = 2012,
  year_end = 2019,
  body_type = 'Saloon',
  engine_options = $rm$[{"name":"316i","power_bhp":134,"fuel":"Petrol","gearbox":"Manual or auto"},{"name":"318i","power_bhp":134,"fuel":"Petrol","gearbox":"Manual or auto"},{"name":"320i EfficientDynamics","power_bhp":167,"fuel":"Petrol","gearbox":"Manual or auto"},{"name":"320i","power_bhp":181,"fuel":"Petrol","gearbox":"Manual or auto"},{"name":"335i","power_bhp":301,"fuel":"Petrol","gearbox":"Manual or auto"},{"name":"340i","power_bhp":321,"fuel":"Petrol","gearbox":"Manual or auto"},{"name":"316d","power_bhp":114,"fuel":"Diesel","gearbox":"Manual or auto"},{"name":"318d","power_bhp":140,"fuel":"Diesel","gearbox":"Manual or auto"},{"name":"330d","power_bhp":254,"fuel":"Diesel","gearbox":"Auto"}]$rm$::jsonb,
  summary = 'The sixth-generation BMW 3 Series (F30) saloon, a popular rear-wheel-drive executive car sold from 2012 and facelifted in 2015, with a broad range of turbo petrol and diesel engines.',
  source_url = 'https://www.autoexpress.co.uk/bmw/3-series/36924/used-bmw-3-series-f30-mk6-2012-2018-review-and-buyers-guide'
WHERE make = 'BMW' AND model = '3 Series' AND generation = 'F30';

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Bluetooth connection problems (F30)', 'On the 2012-2018 F30, phones may struggle to pair over Bluetooth. Auto Express says a BMW dealer software update usually solves it.', 'editorial', 'https://www.autoexpress.co.uk/bmw/3-series/36924/used-bmw-3-series-f30-mk6-2012-2018-review-and-buyers-guide', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'BMW' AND c.model = '3 Series' AND c.generation = 'F30'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Bluetooth connection problems (F30)');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Squeaky front seat frames (F30)', 'Corrosion can make the hinges and adjustment mechanism in the front seat frames squeak.', 'editorial', 'https://www.autoexpress.co.uk/bmw/3-series/36924/used-bmw-3-series-f30-mk6-2012-2018-review-and-buyers-guide', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'BMW' AND c.model = '3 Series' AND c.generation = 'F30'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Squeaky front seat frames (F30)');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Diesel EGR cooler fire-risk recall (F30)', 'Recalls in June 2018 and October 2019 hit diesel F30s with a faulty exhaust gas recirculation (EGR) cooler, which could cause a fire risk from burning soot deposits.', 'editorial', 'https://www.autoexpress.co.uk/bmw/3-series/36924/used-bmw-3-series-f30-mk6-2012-2018-review-and-buyers-guide', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'BMW' AND c.model = '3 Series' AND c.generation = 'F30'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Diesel EGR cooler fire-risk recall (F30)');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Power steering electrics and fuel starvation recalls (F30)', 'Other F30 recalls covered electrical faults that could affect the electric power steering (October 2016), stalling from fuel starvation (2015) and possible clutch failure on manuals (2013).', 'editorial', 'https://www.autoexpress.co.uk/bmw/3-series/36924/used-bmw-3-series-f30-mk6-2012-2018-review-and-buyers-guide', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'BMW' AND c.model = '3 Series' AND c.generation = 'F30'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Power steering electrics and fuel starvation recalls (F30)');

-- BMW 4 Series All years  (batch2/bmw-4-series-all-years.json)
UPDATE public.cars SET
  year_start = 2013,
  year_end = NULL,
  body_type = 'Coupe',
  engine_options = $rm$[{"name":"420i (2013-20)","power_bhp":181,"fuel":"Petrol","gearbox":null},{"name":"428i (2013-20)","power_bhp":241,"fuel":"Petrol","gearbox":null},{"name":"430i (2016-20)","power_bhp":248,"fuel":"Petrol","gearbox":null},{"name":"435i (2013-20)","power_bhp":302,"fuel":"Petrol","gearbox":null},{"name":"440i (2016-20)","power_bhp":321,"fuel":"Petrol","gearbox":null},{"name":"418d (2013-20)","power_bhp":148,"fuel":"Diesel","gearbox":null},{"name":"420d (2013-20)","power_bhp":181,"fuel":"Diesel","gearbox":null},{"name":"425d (2013-20)","power_bhp":215,"fuel":"Diesel","gearbox":null},{"name":"430d (2013-20)","power_bhp":255,"fuel":"Diesel","gearbox":null},{"name":"435d (2013-20)","power_bhp":309,"fuel":"Diesel","gearbox":null},{"name":"420i (2020-on)","power_bhp":181,"fuel":"Petrol","gearbox":null},{"name":"430i (2020-on)","power_bhp":254,"fuel":"Petrol","gearbox":null},{"name":"M440i xDrive (2020-on)","power_bhp":369,"fuel":"Petrol","gearbox":null},{"name":"420d (2020-on)","power_bhp":187,"fuel":"Diesel","gearbox":null},{"name":"430d (2021-on)","power_bhp":282,"fuel":"Diesel","gearbox":null},{"name":"440d xDrive (2021-on)","power_bhp":335,"fuel":"Diesel","gearbox":null}]$rm$::jsonb,
  summary = 'BMW''s 4 Series is the coupe, convertible and Gran Coupe sister of the 3 Series. The first generation ran from 2013 to 2020, and the second generation arrived in October 2020 and is still on sale.',
  source_url = 'https://www.whatcar.com/bmw/4-series/coupe/used-review/n847'
WHERE make = 'BMW' AND model = '4 Series' AND generation = 'All years';

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Crankshaft sensor recall (2018 builds)', 'What Car says a crankshaft sensor problem on some 4 Series coupes built from 15 May to 7 June 2018 could put the engine into a reduced-power emergency mode. A BMW dealer can confirm whether a car is affected and replace the sensor.', 'editorial', 'https://www.whatcar.com/bmw/4-series/coupe/used-review/n847/reliability', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'BMW' AND c.model = '4 Series' AND c.generation = 'All years'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Crankshaft sensor recall (2018 builds)');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Leaking EGR cooler recalls (2014-17 builds)', 'There have been several recalls for leaking exhaust gas recirculation (EGR) coolers across BMW models. For the 4 Series, What Car says they affect cars built between 10 November 2014 and 18 July 2017, and advises contacting a dealer to have the car checked.', 'editorial', 'https://www.whatcar.com/bmw/4-series/coupe/used-review/n847/reliability', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'BMW' AND c.model = '4 Series' AND c.generation = 'All years'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Leaking EGR cooler recalls (2014-17 builds)');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Electrical faults with sensors and displays', 'What Car says owner reviews rate the 2013-20 4 Series Coupe as mechanically solid, but some owners reported electrical problems that kept coming back, mostly involving sensors and dashboard displays and often needing a dealer to sort out.', 'editorial', 'https://www.whatcar.com/bmw/4-series/coupe/used-review/n847', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'BMW' AND c.model = '4 Series' AND c.generation = 'All years'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Electrical faults with sensors and displays');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Sub-standard brake discs recall (2021 builds)', 'Auto Express says the second-generation 4 Series was recalled in March 2021, along with other BMW models. The campaign covered 705 cars built in January and February 2021 that left the factory with sub-standard brake discs, which dealers replaced.', 'editorial', 'https://www.autoexpress.co.uk/bmw/4-series/363313/used-bmw-4-series-mk2-2020-date-review-expensive-exec-oozes-class', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'BMW' AND c.model = '4 Series' AND c.generation = 'All years'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Sub-standard brake discs recall (2021 builds)');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'EGR system fire-risk recall (2020-21 builds)', 'A second recall of the Mk2 4 Series came in August 2022 and affected more than 320,000 BMWs built between October 2020 and June 2021. A faulty EGR system could lead to a fire in the engine''s intake manifold.', 'editorial', 'https://www.autoexpress.co.uk/bmw/4-series/363313/used-bmw-4-series-mk2-2020-date-review-expensive-exec-oozes-class', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'BMW' AND c.model = '4 Series' AND c.generation = 'All years'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'EGR system fire-risk recall (2020-21 builds)');

-- BMW X5 All years  (batch2/bmw-x5-all-years.json)
UPDATE public.cars SET
  year_start = 1999,
  year_end = NULL,
  body_type = 'SUV',
  engine_options = $rm$[{"name":"xDrive30d (2018-on)","power_bhp":261,"fuel":"Diesel","gearbox":null},{"name":"M50d (2018-on)","power_bhp":394,"fuel":"Diesel","gearbox":null},{"name":"xDrive40i (2018-on)","power_bhp":335,"fuel":"Petrol","gearbox":null},{"name":"M50i (2018-on)","power_bhp":523,"fuel":"Petrol","gearbox":null},{"name":"X5 M Competition (2020-on)","power_bhp":616,"fuel":"Petrol","gearbox":null},{"name":"xDrive45e plug-in hybrid (2019-on)","power_bhp":389,"fuel":"Petrol plug-in hybrid","gearbox":null},{"name":"xDrive50e plug-in hybrid (2021-on)","power_bhp":483,"fuel":"Petrol plug-in hybrid","gearbox":null}]$rm$::jsonb,
  summary = 'BMW''s large luxury SUV, first launched in 1999 and now in its fourth generation (from 2018). It is known for road-focused handling, and recent versions come with diesel, petrol and plug-in hybrid power.',
  source_url = 'https://www.whatcar.com/bmw/x5/4x4/used-review/n21110'
WHERE make = 'BMW' AND model = 'X5' AND generation = 'All years';

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'EGR system leak recalls', 'What Car lists recalls for the 2018-on X5 where undetected EGR system leaks could cause heat in the intake manifold, fixed by updated engine software. Other recalls covered EGR coolers that could leak, with affected coolers inspected and replaced.', 'editorial', 'https://www.whatcar.com/bmw/x5/4x4/used-review/n21110/reliability', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'BMW' AND c.model = 'X5' AND c.generation = 'All years'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'EGR system leak recalls');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Starter motor overheating recall', 'On affected X5s, local overheating could occur at the electrical contacts of the starter motor, raising the risk of a thermal event. What Car says BMW replaced the starter motor on affected vehicles.', 'editorial', 'https://www.whatcar.com/bmw/x5/4x4/used-review/n21110/reliability', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'BMW' AND c.model = 'X5' AND c.generation = 'All years'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Starter motor overheating recall');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Front subframe welding recall', 'In a small number of cars, the welding of the front axle support (subframe) was not completed to specification. The affected cars had the front axle support replaced.', 'editorial', 'https://www.whatcar.com/bmw/x5/4x4/used-review/n21110/reliability', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'BMW' AND c.model = 'X5' AND c.generation = 'All years'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Front subframe welding recall');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'High-voltage battery recalls on hybrids', 'What Car lists plug-in hybrid battery recalls: in very rare cases welding residue left in battery production led BMW to test and replace high-voltage batteries, and impurities in some batteries that could cause a short circuit led to battery cells being replaced.', 'editorial', 'https://www.whatcar.com/bmw/x5/4x4/used-review/n21110/reliability', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'BMW' AND c.model = 'X5' AND c.generation = 'All years'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'High-voltage battery recalls on hybrids');

-- Mercedes-Benz A-Class W176  (batch2/mercedes-benz-a-class-w176.json)
UPDATE public.cars SET
  year_start = 2012,
  year_end = 2018,
  body_type = 'Hatchback',
  engine_options = $rm$[{"name":"A 160","power_bhp":101,"fuel":"Petrol","gearbox":"6-speed manual or dual-clutch auto"},{"name":"A 180","power_bhp":122,"fuel":"Petrol","gearbox":"6-speed manual or dual-clutch auto"},{"name":"A 200","power_bhp":156,"fuel":"Petrol","gearbox":"6-speed manual or dual-clutch auto"},{"name":"A 250","power_bhp":211,"fuel":"Petrol","gearbox":"6-speed manual or dual-clutch auto"},{"name":"A 180 CDI / d","power_bhp":109,"fuel":"Diesel","gearbox":"6-speed manual or dual-clutch auto"},{"name":"A 200 CDI / d","power_bhp":136,"fuel":"Diesel","gearbox":"6-speed manual or dual-clutch auto"},{"name":"A 220 CDI / d","power_bhp":168,"fuel":"Diesel","gearbox":"Dual-clutch auto"}]$rm$::jsonb,
  summary = 'The third-generation Mercedes A-Class (W176), a premium small hatch that reached UK roads in December 2012, offered with petrol and diesel engines and a choice of manual or dual-clutch automatic gearboxes.',
  source_url = 'https://www.autoexpress.co.uk/mercedes/class/96324/used-mercedes-class-mk3-2013-2018-review'
WHERE make = 'Mercedes-Benz' AND model = 'A-Class' AND generation = 'W176';

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Dashboard rattles (Mk3)', 'Owners of the 2013-2018 Mk3 report rattles, creaks and squeaks from the dash, mainly around the centre console.', 'editorial', 'https://www.autoexpress.co.uk/mercedes/class/96324/used-mercedes-class-mk3-2013-2018-review', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Mercedes-Benz' AND c.model = 'A-Class' AND c.generation = 'W176'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Dashboard rattles (Mk3)');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Rattling seatbelt height adjusters (early Mk3)', 'On earlier Mk3 cars, the seatbelt height adjusters in the A-pillars tend to rattle loudly. Later cars got a redesigned part.', 'editorial', 'https://www.autoexpress.co.uk/mercedes/class/96324/used-mercedes-class-mk3-2013-2018-review', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Mercedes-Benz' AND c.model = 'A-Class' AND c.generation = 'W176'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Rattling seatbelt height adjusters (early Mk3)');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Mk3 recalls: oil leaks, driveshafts, fuel', 'Mk3 recalls covered airbags, engine oil leaks, loss of drive from faulty driveshafts, possible engine failure from a manufacturing fault and fuel leaks that could lead to fire.', 'editorial', 'https://www.autoexpress.co.uk/mercedes/class/96324/used-mercedes-class-mk3-2013-2018-review', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Mercedes-Benz' AND c.model = 'A-Class' AND c.generation = 'W176'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Mk3 recalls: oil leaks, driveshafts, fuel');

-- Mercedes-Benz A45 AMG All years  (batch2/mercedes-benz-a45-amg-all-years.json)
UPDATE public.cars SET
  year_start = 2013,
  year_end = NULL,
  body_type = 'Hatchback',
  engine_options = $rm$[{"name":"2.0 turbo (W176 A 45 AMG, 2013-15)","power_bhp":355,"fuel":"Petrol","gearbox":"Automatic"},{"name":"2.0 turbo (W176 A 45 AMG, post-2015)","power_bhp":376,"fuel":"Petrol","gearbox":"Automatic"},{"name":"2.0 turbo (W177 AMG A 45, 2019-on)","power_bhp":415,"fuel":"Petrol","gearbox":"8-speed automatic"}]$rm$::jsonb,
  summary = 'Mercedes-AMG''s hot A-Class hatchback, four-wheel drive with a highly turbocharged 2.0-litre four-cylinder engine. The first A 45 AMG went on sale in the UK in August 2013, and the current generation arrived in 2019.',
  source_url = 'https://www.autocar.co.uk/car-review/mercedes-amg/A45-2013-2018/reliability'
WHERE make = 'Mercedes-Benz' AND model = 'A45 AMG' AND generation = 'All years';

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Turbo oil feed recall on early 2014 cars', 'Autocar says early 2014 A45s had problems with the oil supply to the turbo. These cars had no anti-surge valve, so pressure vented through the turbo impeller and wore it. Mercedes issued a recall to repair this, so check the work has been done.', 'editorial', 'https://www.autocar.co.uk/car-review/mercedes-amg/A45-2013-2018/reliability', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Mercedes-Benz' AND c.model = 'A45 AMG' AND c.generation = 'All years'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Turbo oil feed recall on early 2014 cars');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Crankshaft sensor causing sluggish throttle', 'If the engine hesitates or reacts slowly when you press the accelerator on a test drive, Autocar says the crankshaft sensor could be to blame.', 'editorial', 'https://www.autocar.co.uk/car-review/mercedes-amg/A45-2013-2018/reliability', '2026-12-16'::date, 30, 50, 'https://www.autocar.co.uk/car-review/mercedes-amg/A45-2013-2018/reliability'
FROM public.cars c
WHERE c.make = 'Mercedes-Benz' AND c.model = 'A45 AMG' AND c.generation = 'All years'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Crankshaft sensor causing sluggish throttle');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Coolant leaks from water pump or thermostat housing', 'Autocar says coolant leaks can occur because of failures of the water pump and the thermostat housing. Look for signs of coolant loss.', 'editorial', 'https://www.autocar.co.uk/car-review/mercedes-amg/A45-2013-2018/reliability', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Mercedes-Benz' AND c.model = 'A45 AMG' AND c.generation = 'All years'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Coolant leaks from water pump or thermostat housing');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Gearbox crunch when selecting reverse from cold', 'Listen for a distinct crunch from the gearbox when putting the car into reverse from cold. Autocar says software updates can cure it, but it can also be a mechanical issue that could cost a fortune without a warranty. Also watch for slow and jerky downshifts.', 'editorial', 'https://www.autocar.co.uk/car-review/mercedes-amg/A45-2013-2018/reliability', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Mercedes-Benz' AND c.model = 'A45 AMG' AND c.generation = 'All years'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Gearbox crunch when selecting reverse from cold');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Boot drain plugs leaking into rear footwells', 'Drain plugs in the boot can let water into the rear footwells. Autocar advises checking the plugs themselves and the carpets for damp. Autocar also notes the air-conditioning compressor can fail, which it says costs more than £300 to replace.', 'editorial', 'https://www.autocar.co.uk/car-review/mercedes-amg/A45-2013-2018/reliability', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Mercedes-Benz' AND c.model = 'A45 AMG' AND c.generation = 'All years'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Boot drain plugs leaking into rear footwells');

-- Mercedes-Benz C-Class W205  (batch2/mercedes-benz-c-class-w205.json)
UPDATE public.cars SET
  year_start = 2014,
  year_end = 2021,
  body_type = 'Saloon',
  engine_options = $rm$[{"name":"C 180","power_bhp":153,"fuel":"Petrol","gearbox":"Manual or auto"},{"name":"C 200 (2.0)","power_bhp":181,"fuel":"Petrol","gearbox":"Manual or auto"},{"name":"C 200 (1.5 mild hybrid)","power_bhp":181,"fuel":"Petrol","gearbox":"9G-Tronic auto"},{"name":"C 300","power_bhp":254,"fuel":"Petrol","gearbox":"9G-Tronic auto"},{"name":"C 200 d / BlueTEC","power_bhp":134,"fuel":"Diesel","gearbox":"Manual or auto"},{"name":"C 200 d (2018-on)","power_bhp":157,"fuel":"Diesel","gearbox":"Manual or auto"},{"name":"C 220 d / BlueTEC","power_bhp":167,"fuel":"Diesel","gearbox":"Manual or auto"},{"name":"C 220 d (later)","power_bhp":191,"fuel":"Diesel","gearbox":"9G-Tronic auto"},{"name":"C 250 d","power_bhp":201,"fuel":"Diesel","gearbox":"Auto"},{"name":"C 300 d","power_bhp":241,"fuel":"Diesel","gearbox":"9G-Tronic auto"}]$rm$::jsonb,
  summary = 'The fourth-generation Mercedes C-Class (W205), a comfortable executive saloon sold from 2014 to 2021, with petrol, diesel and later plug-in hybrid engines.',
  source_url = 'https://www.autoexpress.co.uk/mercedes/c-class/36948/used-mercedes-c-class-mk4-2014-2021-review-problems-recalls'
WHERE make = 'Mercedes-Benz' AND model = 'C-Class' AND generation = 'W205';

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Squealing front brakes (Mk4)', 'On the 2014-2021 Mk4, the brakes (mostly the fronts) can squeal, and Auto Express says this can be hard to cure.', 'editorial', 'https://www.autoexpress.co.uk/mercedes/c-class/36948/used-mercedes-c-class-mk4-2014-2021-review-problems-recalls', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Mercedes-Benz' AND c.model = 'C-Class' AND c.generation = 'W205'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Squealing front brakes (Mk4)');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Excessive wind noise (Mk4)', 'Badly fitting doors and seals can let a lot of wind noise into the cabin.', 'editorial', 'https://www.autoexpress.co.uk/mercedes/c-class/36948/used-mercedes-c-class-mk4-2014-2021-review-problems-recalls', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Mercedes-Benz' AND c.model = 'C-Class' AND c.generation = 'W205'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Excessive wind noise (Mk4)');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Stained MB-Tex upholstery (Mk4)', 'The artificial leather MB-Tex seat covering can discolour and look stained.', 'editorial', 'https://www.autoexpress.co.uk/mercedes/c-class/36948/used-mercedes-c-class-mk4-2014-2021-review-problems-recalls', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Mercedes-Benz' AND c.model = 'C-Class' AND c.generation = 'W205'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Stained MB-Tex upholstery (Mk4)');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'AdBlue and steering recalls (Mk4)', 'The Mk4 has had 20 recalls, including leaking AdBlue filler pipes on diesels, loss of power steering assistance, oil and fuel leaks, stalling and a steering column that could work loose.', 'editorial', 'https://www.autoexpress.co.uk/mercedes/c-class/36948/used-mercedes-c-class-mk4-2014-2021-review-problems-recalls', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Mercedes-Benz' AND c.model = 'C-Class' AND c.generation = 'W205'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'AdBlue and steering recalls (Mk4)');

-- MINI Hatch F56  (batch2/mini-hatch-f56.json)
UPDATE public.cars SET
  year_start = 2014,
  year_end = 2024,
  body_type = 'Hatchback',
  engine_options = $rm$[{"name":"One 1.2","power_bhp":101,"fuel":"Petrol","gearbox":"Manual or auto"},{"name":"One 1.5 (later)","power_bhp":100,"fuel":"Petrol","gearbox":"Manual or auto"},{"name":"Cooper 1.5","power_bhp":136,"fuel":"Petrol","gearbox":"Manual or auto"},{"name":"Cooper S 2.0","power_bhp":197,"fuel":"Petrol","gearbox":"Manual or auto"},{"name":"JCW 2.0","power_bhp":231,"fuel":"Petrol","gearbox":"Manual or auto"},{"name":"One D 1.5","power_bhp":94,"fuel":"Diesel","gearbox":"Manual"},{"name":"Cooper D 1.5","power_bhp":115,"fuel":"Diesel","gearbox":"Manual or auto"},{"name":"Cooper SD 2.0","power_bhp":168,"fuel":"Diesel","gearbox":"Manual or auto"}]$rm$::jsonb,
  summary = 'The third-generation MINI Hatch (F56), sold from 2014 to 2024 as a three-door and five-door, is a fun premium small car with petrol engines from the One to the JCW and a choice of diesels.',
  source_url = 'https://www.whatcar.com/mini/hatchback/hatchback/used-review/n906'
WHERE make = 'MINI' AND model = 'Hatch' AND generation = 'F56';

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Crankshaft bearing fault (2014-15 Cooper S)', 'Autocar warns that 2014-2015 Cooper S models were recalled for a defective crankshaft bearing, with engines rebuilt or replaced. Check the full engine was replaced, since other parts may have been damaged.', 'editorial', 'https://www.autocar.co.uk/car-review/mini/hatchback-2014-2024/reliability', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'MINI' AND c.model = 'Hatch' AND c.generation = 'F56'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Crankshaft bearing fault (2014-15 Cooper S)');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'High oil use on hotter models', 'Autocar says high oil consumption is common on the hotter versions of the 2014-2024 hatch, so check the oil level and look for yearly servicing.', 'editorial', 'https://www.autocar.co.uk/car-review/mini/hatchback-2014-2024/reliability', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'MINI' AND c.model = 'Hatch' AND c.generation = 'F56'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'High oil use on hotter models');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Knocking front suspension bushes', 'Worn front control arm bushes cause a knocking noise from the front suspension. Autocar puts a new bush at around £30.', 'editorial', 'https://www.autocar.co.uk/car-review/mini/hatchback-2014-2024/reliability', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'MINI' AND c.model = 'Hatch' AND c.generation = 'F56'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Knocking front suspension bushes');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Paint rubbed by door seals and cloudy mirrors', 'The door seal rubber can wear through the paint on the door shuts. Autocar also flags clouding wing mirror glass, which it says costs about £20 to replace.', 'editorial', 'https://www.autocar.co.uk/car-review/mini/hatchback-2014-2024/reliability', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'MINI' AND c.model = 'Hatch' AND c.generation = 'F56'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Paint rubbed by door seals and cloudy mirrors');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Heated seat faults', 'Check the heated seats work and the dashboard light stays on when switched on. Autocar says a fault is down to either the heating element or the control module.', 'editorial', 'https://www.autocar.co.uk/car-review/mini/hatchback-2014-2024/reliability', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'MINI' AND c.model = 'Hatch' AND c.generation = 'F56'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Heated seat faults');

-- Porsche Taycan All years  (batch2/porsche-taycan-all-years.json)
UPDATE public.cars SET
  year_start = 2019,
  year_end = NULL,
  body_type = 'Saloon',
  engine_options = $rm$[{"name":"Taycan RWD (current 320kW)","power_bhp":430,"fuel":"Electric","gearbox":null},{"name":"Taycan 4S (current 440kW)","power_bhp":590,"fuel":"Electric","gearbox":null},{"name":"Taycan Turbo (current 649kW)","power_bhp":871,"fuel":"Electric","gearbox":null},{"name":"Early Taycan / 4S / Turbo / Turbo S (pre-facelift)","power_bhp":null,"fuel":"Electric","gearbox":null}]$rm$::jsonb,
  summary = 'Porsche''s all-electric sports saloon, launched in 2019 and still on sale, also offered as the Sport Turismo and Cross Turismo estates. It is praised for sports-car handling, comfort and fast charging.',
  source_url = 'https://www.autoexpress.co.uk/porsche/taycan'
WHERE make = 'Porsche' AND model = 'Taycan' AND generation = 'All years';

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Front brake hose recall', 'What Car lists a recall where the front brake hoses on both sides were fitted with too tight a bend. Over time the hose material could weaken and the hose could fail, so Porsche replaced the front brake hoses on affected cars.', 'editorial', 'https://www.whatcar.com/porsche/taycan/saloon/used-review/n26000/reliability', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Porsche' AND c.model = 'Taycan' AND c.generation = 'All years'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Front brake hose recall');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'High-voltage battery module recalls', 'What Car lists recalls for production issues at the battery module supplier, and for short circuits within battery modules that could lead to thermal events or fire. On affected cars Porsche replaced the battery modules, and in one case also installed updated battery diagnostic software.', 'editorial', 'https://www.whatcar.com/porsche/taycan/saloon/used-review/n26000/reliability', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Porsche' AND c.model = 'Taycan' AND c.generation = 'All years'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'High-voltage battery module recalls');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, '''Drive control disturbed'' warning', 'Some Taycans can show the warning ''Drive control disturbed - Park vehicle safely'' on the instrument cluster. The recall fix was reprogramming the high-voltage power electronics with corrected software.', 'editorial', 'https://www.whatcar.com/porsche/taycan/saloon/used-review/n26000/reliability', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Porsche' AND c.model = 'Taycan' AND c.generation = 'All years'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = '''Drive control disturbed'' warning');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Software glitches and charging problems', 'What Car says owners reported problems with the car''s software, such as crashes and faults in the infotainment and navigation systems. Some also had charging problems, such as slow charging or trouble connecting to chargers, that needed a dealer visit.', 'editorial', 'https://www.whatcar.com/porsche/taycan/saloon/used-review/n26000/reliability', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Porsche' AND c.model = 'Taycan' AND c.generation = 'All years'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Software glitches and charging problems');

-- Safety check: abort (roll back) if any page did not match exactly one existing car.
DO $chk$
DECLARE missing text;
BEGIN
  SELECT string_agg(v.make || ' ' || v.model || ' ' || v.generation, ', ') INTO missing
  FROM (VALUES
    ('Audi', 'A3', '8V'),
    ('Audi', 'A4', 'B8'),
    ('Audi', 'RS3', 'All years'),
    ('BMW', '1 Series', 'F20'),
    ('BMW', '3 Series', 'F30'),
    ('BMW', '4 Series', 'All years'),
    ('BMW', 'X5', 'All years'),
    ('Mercedes-Benz', 'A-Class', 'W176'),
    ('Mercedes-Benz', 'A45 AMG', 'All years'),
    ('Mercedes-Benz', 'C-Class', 'W205'),
    ('MINI', 'Hatch', 'F56'),
    ('Porsche', 'Taycan', 'All years')
  ) AS v(make, model, generation)
  WHERE (SELECT count(*) FROM public.cars c WHERE c.make = v.make AND c.model = v.model AND c.generation = v.generation) <> 1;
  IF missing IS NOT NULL THEN RAISE EXCEPTION 'Car page not found exactly once: %', missing; END IF;
END
$chk$;

COMMIT;

-- ===================== batch3 =====================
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

-- ===================== batch4 =====================
-- RevMate Browse Cars fill-in: batch4
-- Updates car info on 8 EXISTING car pages and adds up to 39 editorial faults.
-- UPDATE-only on cars (no new cars, status untouched). Faults are only inserted, never updated or deleted;
-- a fault is skipped if that car already has a fault with the same title. Safe to run twice.
-- Pages that are car-info only (existing faults untouched): Fiesta Mk7, Focus Mk3, Golf Mk7, Qashqai J11.
-- Generated from browse-fill/batch4/*.json on 16 Dec 2026. Run as a whole.

BEGIN;

-- Land Rover Defender 90/110 Td5  (batch4/land-rover-defender-90-110-td5.json)
UPDATE public.cars SET
  year_start = 1998,
  year_end = 2007,
  body_type = 'SUV',
  engine_options = $rm$[{"name":"2.5 Td5","power_bhp":null,"fuel":"Diesel","gearbox":"5-speed manual"}]$rm$::jsonb,
  summary = 'Defender 90 and 110 with the five-cylinder 2.5 Td5 diesel, fitted from 1998 until the Ford-sourced 2.4 TDCi arrived in 2007; a tough, simple ladder-frame 4x4 with strong club and specialist support.',
  source_url = 'https://www.classicsworld.co.uk/guides/land-rover-defender-buyers-guide/'
WHERE make = 'Land Rover' AND model = 'Defender' AND generation = '90/110 Td5';

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Front bulkhead corrosion', 'Rust is very likely on older Defenders, and the front bulkhead is the worst area. It corrodes around the windscreen, the fresh-air vents and the footwells, and is very expensive to put right.', 'editorial', 'https://www.classicsworld.co.uk/guides/land-rover-defender-buyers-guide/', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Land Rover' AND c.model = 'Defender' AND c.generation = '90/110 Td5'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Front bulkhead corrosion');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Chassis rust', 'The steel chassis rots, with the rear crossmember usually going first. Rust can attack the rails, outriggers and other sections, and in the worst cases outriggers have to be cut out and replaced.', 'editorial', 'https://www.classicsworld.co.uk/guides/land-rover-defender-buyers-guide/', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Land Rover' AND c.model = 'Defender' AND c.generation = '90/110 Td5'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Chassis rust');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Td5 leaking injector seals and pump failures', 'Classics World says the main Td5 weak points are leaking injector seals, which cause poor starting, and injector pumps that can fail.', 'editorial', 'https://www.classicsworld.co.uk/guides/land-rover-defender-buyers-guide/', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Land Rover' AND c.model = 'Defender' AND c.generation = '90/110 Td5'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Td5 leaking injector seals and pump failures');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Cracked Td5 cylinder heads', 'Td5 cylinder heads can crack inside because of the high fuel pressure and thin walls, which lets diesel leak down into the sump.', 'editorial', 'https://www.classicsworld.co.uk/guides/land-rover-defender-buyers-guide/', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Land Rover' AND c.model = 'Defender' AND c.generation = '90/110 Td5'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Cracked Td5 cylinder heads');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Clutch and transmission wear', 'Autocar advises checking the clutch, which can fail in as little as 35,000 miles, along with gearbox oil leaks and that low ratio and the differential lock work. Classics World also flags the clutch fork as a weak point.', 'editorial', 'https://www.autocar.co.uk/car-news/used-cars-used-car-buying-guides/used-buying-guide-land-rover-defender', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Land Rover' AND c.model = 'Defender' AND c.generation = '90/110 Td5'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Clutch and transmission wear');

-- Land Rover Discovery Series 1  (batch4/land-rover-discovery-series-1.json)
UPDATE public.cars SET
  year_start = 1989,
  year_end = 1998,
  body_type = 'SUV',
  engine_options = $rm$[{"name":"200Tdi / 300Tdi","power_bhp":112,"fuel":"Diesel","gearbox":null},{"name":"3.5 V8 (carburettor)","power_bhp":145,"fuel":"Petrol","gearbox":null},{"name":"3.5 V8i (fuel injection, pre-1994)","power_bhp":163,"fuel":"Petrol","gearbox":null},{"name":"3.9 V8 (1994 Efi)","power_bhp":180,"fuel":"Petrol","gearbox":null},{"name":"2.0 Mpi","power_bhp":134,"fuel":"Petrol","gearbox":null}]$rm$::jsonb,
  summary = 'First-generation Discovery (1989-1998), a seven-seat family 4x4 with 200Tdi and 300Tdi diesels and Rover V8 petrols; hugely capable off road and for towing, and now a rising classic if rust-free.',
  source_url = 'https://www.landrovermonthly.co.uk/articles/buying-guide-discovery-1/'
WHERE make = 'Land Rover' AND model = 'Discovery' AND generation = 'Series 1';

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Body rust', 'Corrosion is the biggest threat to a Discovery 1. Land Rover Monthly lists the inner wings, wheel arches, sills, footwells and boot floor as the areas most at risk, although the chassis is rarely badly affected.', 'editorial', 'https://www.landrovermonthly.co.uk/articles/buying-guide-discovery-1/', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Land Rover' AND c.model = 'Discovery' AND c.generation = 'Series 1'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Body rust');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Leaking sunroofs', 'The sunroofs are notorious for leaking, usually because the drain tubes get blocked.', 'editorial', 'https://www.landrovermonthly.co.uk/articles/buying-guide-discovery-1/', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Land Rover' AND c.model = 'Discovery' AND c.generation = 'Series 1'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Leaking sunroofs');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'R380 gearbox synchro wear', 'As it ages, the R380 gearbox can lose synchromesh on second gear, and fourth gear can become notchy to engage.', 'editorial', 'https://www.landrovermonthly.co.uk/articles/buying-guide-discovery-1/', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Land Rover' AND c.model = 'Discovery' AND c.generation = 'Series 1'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'R380 gearbox synchro wear');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Swivel balls, steering box and bushes', 'Classic & Sports Car advises looking for corrosion on the swivel balls, play in the steering box, oil leaks from either of those and from the axles, and tired rubber bushes, many of which have been replaced with polyurethane.', 'editorial', 'https://www.classicandsportscar.com/features/buyers-guide-land-rover-discovery', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Land Rover' AND c.model = 'Discovery' AND c.generation = 'Series 1'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Swivel balls, steering box and bushes');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'V8 overheating and head gasket failure', 'On V8 petrols, beware of overheating or coolant loss, which could be a head gasket failure. On the Tdi diesels, check the cambelt has been changed on schedule and watch for heavy exhaust smoke.', 'editorial', 'https://www.classicandsportscar.com/features/buyers-guide-land-rover-discovery', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Land Rover' AND c.model = 'Discovery' AND c.generation = 'Series 1'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'V8 overheating and head gasket failure');

-- Land Rover Range Rover Classic  (batch4/land-rover-range-rover-classic.json)
UPDATE public.cars SET
  year_start = 1970,
  year_end = 1996,
  body_type = 'SUV',
  engine_options = $rm$[{"name":"3.5 V8 (carburettor, 1971-1983)","power_bhp":125,"fuel":"Petrol","gearbox":null},{"name":"3.5 V8 EFi (1986-on)","power_bhp":165,"fuel":"Petrol","gearbox":null},{"name":"3.9 V8 EFi (1989-1996)","power_bhp":185,"fuel":"Petrol","gearbox":null},{"name":"4.2 V8 (LSE)","power_bhp":200,"fuel":"Petrol","gearbox":null},{"name":"2.4 VM turbo diesel","power_bhp":112,"fuel":"Diesel","gearbox":null},{"name":"2.5 Tdi diesel","power_bhp":119,"fuel":"Diesel","gearbox":null}]$rm$::jsonb,
  summary = 'Original Range Rover (1970-1996), later called the Classic: a coil-sprung luxury 4x4 with Rover V8 petrols, VM and Tdi diesels, and air suspension on the long-wheelbase LSE; now a sought-after classic.',
  source_url = 'https://www.autoexpress.co.uk/land-rover/range-rover/100656/range-rover-classic-1970-1996-buying-guide'
WHERE make = 'Land Rover' AND model = 'Range Rover' AND generation = 'Classic';

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Rust in the steel body structure', 'Although most outer panels are aluminium, the steel structure underneath rusts. Check the door shuts, sills, inner arches, floors, bulkhead, tailgate frames and chassis, especially around the rear axle and the body mounts.', 'editorial', 'https://classicsworld.co.uk/guides/range-rover-classic-buyers-guide/', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Land Rover' AND c.model = 'Range Rover' AND c.generation = 'Classic'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Rust in the steel body structure');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Cracked bores in 3.9 and 4.2 V8s', 'The later 3.9 and 4.2-litre V8s are known for cracked cylinder bores. The usual cure is fitting ''top hat'' liners, a costly machining job, but it keeps the original engine number.', 'editorial', 'https://classicsworld.co.uk/guides/range-rover-classic-buyers-guide/', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Land Rover' AND c.model = 'Range Rover' AND c.generation = 'Classic'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Cracked bores in 3.9 and 4.2 V8s');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Worn diesel injection pumps and timing belts', 'Diesel models are prone to worn injection pumps, and the timing belt is the bigger worry: if it has not been changed recently, it should be done straight away on a new purchase.', 'editorial', 'https://classicsworld.co.uk/guides/range-rover-classic-buyers-guide/', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Land Rover' AND c.model = 'Range Rover' AND c.generation = 'Classic'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Worn diesel injection pumps and timing belts');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Manual gearbox wear and low oil', 'Manual gearboxes often had hard lives, and towing can wear the first-to-second synchros. A loud clunk on and off the throttle suggests a worn mainshaft, and the LT77 is known for losing oil without warning.', 'editorial', 'https://classicsworld.co.uk/guides/range-rover-classic-buyers-guide/', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Land Rover' AND c.model = 'Range Rover' AND c.generation = 'Classic'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Manual gearbox wear and low oil');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Steering box leaks and shimmy', 'The steering box can weep fluid past its seals, especially with the wheel held on full lock. The mess usually looks worse than it is, but Classics World says fitting a new box is the only proper cure in the end. A worn steering damper is a common cause of steering shimmy.', 'editorial', 'https://classicsworld.co.uk/guides/range-rover-classic-buyers-guide/', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Land Rover' AND c.model = 'Range Rover' AND c.generation = 'Classic'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Steering box leaks and shimmy');

-- Land Rover Range Rover Evoque L538  (batch4/land-rover-range-rover-evoque-l538.json)
UPDATE public.cars SET
  year_start = 2011,
  year_end = 2018,
  body_type = 'SUV',
  engine_options = $rm$[{"name":"2.2 eD4 / TD4","power_bhp":150,"fuel":"Diesel","gearbox":"6-speed manual"},{"name":"2.2 SD4","power_bhp":190,"fuel":"Diesel","gearbox":null},{"name":"2.0 eD4 (from 2015)","power_bhp":148,"fuel":"Diesel","gearbox":null},{"name":"2.0 TD4 (from 2015)","power_bhp":178,"fuel":"Diesel","gearbox":null},{"name":"2.0 SD4 (from 2015)","power_bhp":237,"fuel":"Diesel","gearbox":null},{"name":"2.0 Si4","power_bhp":237,"fuel":"Petrol","gearbox":null}]$rm$::jsonb,
  summary = 'First-generation Range Rover Evoque (2011-2018), a stylish compact luxury SUV in three-door, five-door and later convertible forms, with 2.2 diesels and a 2.0 petrol at first and Ingenium 2.0 engines after the 2015 facelift.',
  source_url = 'https://www.autoexpress.co.uk/land-rover/range-rover-evoque/95469/used-range-rover-evoque-mk1-2011-2018-review'
WHERE make = 'Land Rover' AND model = 'Range Rover Evoque' AND generation = 'L538';

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Electrical faults', 'Land Rover does not have the best reliability record, and Auto Express says electrical gremlins are a common complaint from Evoque owners. Carbuyer also names electrical and infotainment trouble as common issues.', 'editorial', 'https://www.autoexpress.co.uk/land-rover/range-rover-evoque/95469/used-range-rover-evoque-mk1-2011-2018-review', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Land Rover' AND c.model = 'Range Rover Evoque' AND c.generation = 'L538'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Electrical faults');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Automatic gearbox problems', 'What Car? says automatic gearbox problems are fairly common on the Evoque, ranging from software faults and actuator problems to faults with the gearbox itself.', 'editorial', 'https://www.whatcar.com/land-rover/range-rover-evoque/4x4/used-review/n846/reliability', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Land Rover' AND c.model = 'Range Rover Evoque' AND c.generation = 'L538'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Automatic gearbox problems');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Suspension clonks', 'Auto Express says clonks from the front or rear suspension can be heard over bumps, and that there is still no definite fix for it.', 'editorial', 'https://www.autoexpress.co.uk/land-rover/range-rover-evoque/95469/used-range-rover-evoque-mk1-2011-2018-review', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Land Rover' AND c.model = 'Range Rover Evoque' AND c.generation = 'L538'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Suspension clonks');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Stop-start flywheel wear', 'On cars with stop-start, What Car? says the flywheel tends to wear early because of the constant stopping and starting. Heavy vibration through the clutch pedal is the usual sign.', 'editorial', 'https://www.whatcar.com/land-rover/range-rover-evoque/4x4/used-review/n846/reliability', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Land Rover' AND c.model = 'Range Rover Evoque' AND c.generation = 'L538'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Stop-start flywheel wear');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Misaligned tailgate', 'What Car? reports known problems with tailgate alignment on the Evoque, which can also put the reversing camera image slightly out of line.', 'editorial', 'https://www.whatcar.com/land-rover/range-rover-evoque/4x4/used-review/n846/reliability', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Land Rover' AND c.model = 'Range Rover Evoque' AND c.generation = 'L538'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Misaligned tailgate');

-- Peugeot 208 Mk1  (batch4/peugeot-208-mk1.json)
UPDATE public.cars SET
  year_start = 2012,
  year_end = 2019,
  body_type = 'Hatchback',
  engine_options = $rm$[{"name":"1.0","power_bhp":68,"fuel":"Petrol","gearbox":null},{"name":"1.2 PureTech 82","power_bhp":82,"fuel":"Petrol","gearbox":null},{"name":"1.2 PureTech 110","power_bhp":110,"fuel":"Petrol","gearbox":null},{"name":"1.4","power_bhp":95,"fuel":"Petrol","gearbox":null},{"name":"1.6 (regular 208)","power_bhp":158,"fuel":"Petrol","gearbox":null},{"name":"1.6 GTi","power_bhp":197,"fuel":"Petrol","gearbox":"6-speed manual"},{"name":"1.4 diesel (pre-facelift)","power_bhp":70,"fuel":"Diesel","gearbox":null},{"name":"1.6 diesel 92/115 (pre-facelift)","power_bhp":92,"fuel":"Diesel","gearbox":null},{"name":"1.6 diesel 75/99/120 (post-facelift)","power_bhp":75,"fuel":"Diesel","gearbox":null}]$rm$::jsonb,
  summary = 'First-generation Peugeot 208 (2012-2019), a stylish supermini with mostly petrol engines including the 1.2 PureTech, plus diesels and the GTi hot hatch; well equipped and cheap to run, but with a mixed reliability record.',
  source_url = 'https://www.autoexpress.co.uk/peugeot/208/99371/used-peugeot-208-mk1-2012-2019-engines-performance-drive'
WHERE make = 'Peugeot' AND model = '208' AND generation = 'Mk1';

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'PureTech wet timing belt failure', 'The 1.2 PureTech petrol''s wet timing belt can break down and cause major engine damage, and pieces of belt can block oil passages and starve the engine of oil. Autocar advises checking the service history to see if the belt has been changed.', 'editorial', 'https://www.autocar.co.uk/car-review/peugeot/208-2012-2019/reliability', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Peugeot' AND c.model = '208' AND c.generation = 'Mk1'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'PureTech wet timing belt failure');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Engine thermostat failure', 'A warning light, a knocking noise or a temperature gauge that moves up and down can point to a failed engine thermostat.', 'editorial', 'https://www.autocar.co.uk/car-review/peugeot/208-2012-2019/reliability', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Peugeot' AND c.model = '208' AND c.generation = 'Mk1'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Engine thermostat failure');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Rear washer leak and tailgate struts', 'The rear washer can leak water into the boot, so check the load area is dry. The tailgate struts are also known to fail, letting the hatch drop shut, and a new strut is the only fix.', 'editorial', 'https://www.autocar.co.uk/car-review/peugeot/208-2012-2019/reliability', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Peugeot' AND c.model = '208' AND c.generation = 'Mk1'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Rear washer leak and tailgate struts');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Touchscreen and interior trim faults', 'Auto Express says the Mk1 208 has not had the strongest reliability record, with interior trim problems and touchscreen faults raised by owners in its Driver Power surveys, along with electrical issues.', 'editorial', 'https://www.autoexpress.co.uk/peugeot/208/99371/used-peugeot-208-mk1-2012-2019-reliability-owner-reviews', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Peugeot' AND c.model = '208' AND c.generation = 'Mk1'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Touchscreen and interior trim faults');

-- Suzuki Jimny SN413 (Mk2)  (batch4/suzuki-jimny-sn413-mk2.json)
UPDATE public.cars SET
  year_start = 1998,
  year_end = 2018,
  body_type = 'SUV',
  engine_options = $rm$[{"name":"1.3 (to 2005)","power_bhp":82,"fuel":"Petrol","gearbox":null},{"name":"1.3 M13A (from March 2005)","power_bhp":85,"fuel":"Petrol","gearbox":null}]$rm$::jsonb,
  summary = 'Third-generation Jimny (1998-2018), a tiny ladder-frame 4x4 with a 1.3 petrol, low-range gearing and real off-road ability; basic and thirsty, but hugely popular with green-laners.',
  source_url = 'https://www.autoexpress.co.uk/suzuki/jimny/20398/1998-2018-4x4'
WHERE make = 'Suzuki' AND model = 'Jimny' AND generation = 'SN413 (Mk2)';

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Corrosion underneath', 'Rust is a real problem on older Jimnys, and Auto Express says a tidy-looking car can hide severe corrosion underneath. Cars used off road suffer more, because mud left on traps moisture.', 'editorial', 'https://www.autoexpress.co.uk/suzuki/jimny/20398/1998-2018-4x4', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Suzuki' AND c.model = 'Jimny' AND c.generation = 'SN413 (Mk2)'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Corrosion underneath');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Timing belt on earlier engines', 'The earlier 1.3 engine used a timing belt that needs changing every 70,000 miles, so look for proof in the service history. Older cars can also leak coolant from perished hoses or the radiator.', 'editorial', 'https://www.whatcar.com/suzuki/jimny/4x4/used-review/n639/reliability', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Suzuki' AND c.model = 'Jimny' AND c.generation = 'SN413 (Mk2)'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Timing belt on earlier engines');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Soft-top leaks on early cars', 'Early soft-tops often leak, both because the seals perish with age and because the clips can break so the roof no longer fits properly. What Car? says a replacement roof is often the only answer and can cost up to £500 plus fitting.', 'editorial', 'https://www.whatcar.com/suzuki/jimny/4x4/used-review/n639/reliability', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Suzuki' AND c.model = 'Jimny' AND c.generation = 'SN413 (Mk2)'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Soft-top leaks on early cars');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Four-wheel drive not engaging', 'The Jimny does not drive all four wheels all the time, so check the system engages the front wheels. The vacuum lines to the front hubs can perish, so have the system inspected.', 'editorial', 'https://www.whatcar.com/suzuki/jimny/4x4/used-review/n639/reliability', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Suzuki' AND c.model = 'Jimny' AND c.generation = 'SN413 (Mk2)'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Four-wheel drive not engaging');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Steering wobble from worn parts', 'Worn suspension parts, wheel bearings, tired CV joints or poor wheel balancing will cause a noticeable wobble in the steering wheel above 50mph.', 'editorial', 'https://www.whatcar.com/suzuki/jimny/4x4/used-review/n639/reliability', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Suzuki' AND c.model = 'Jimny' AND c.generation = 'SN413 (Mk2)'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Steering wobble from worn parts');

-- Tesla Model 3 2017  (batch4/tesla-model-3-2017.json)
UPDATE public.cars SET
  year_start = 2019,
  year_end = NULL,
  body_type = 'Saloon',
  engine_options = $rm$[{"name":"Standard Range Plus","power_bhp":null,"fuel":"Electric","gearbox":null},{"name":"Long Range","power_bhp":null,"fuel":"Electric","gearbox":null},{"name":"Performance","power_bhp":null,"fuel":"Electric","gearbox":null}]$rm$::jsonb,
  summary = 'Tesla Model 3, on UK sale from spring 2019 as Standard Range Plus, Long Range and Performance saloons; quick, long-ranged and packed with tech, though build quality and finish have drawn criticism.',
  source_url = 'https://www.autoexpress.co.uk/tesla/model-3/358422/used-tesla-model-3-mk1-2019-date-review-first-tesla-masses'
WHERE make = 'Tesla' AND model = 'Model 3' AND generation = '2017';

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Uneven panel gaps and thin paint', 'Auto Express says panel alignment can be poor and low-quality paint is not unusual, and that jet washing can easily damage it. What Car? owners also report uneven panel gaps and paint that chips easily.', 'editorial', 'https://www.autoexpress.co.uk/tesla/model-3/358422/used-tesla-model-3-mk1-2019-date-review-first-tesla-masses', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Tesla' AND c.model = 'Model 3' AND c.generation = '2017'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Uneven panel gaps and thin paint');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Cracked rear screen and water leaks', 'Auto Express says the rear screen can crack as the body flexes, and advises checking for signs of water leaks because the door seals do not always keep water out.', 'editorial', 'https://www.autoexpress.co.uk/tesla/model-3/358422/used-tesla-model-3-mk1-2019-date-review-first-tesla-masses', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Tesla' AND c.model = 'Model 3' AND c.generation = '2017'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Cracked rear screen and water leaks');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Front suspension arm and bush noises', 'Earlier Model 3s can develop squeaks, knocks or clonks from the front suspension arms and bushes as mileage builds. Listen at low speed and over rough surfaces, and look for uneven inner tyre wear.', 'editorial', 'https://www.whatcar.com/tesla/model-3/hatchback/used-review/n22340/reliability', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Tesla' AND c.model = 'Model 3' AND c.generation = '2017'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Front suspension arm and bush noises');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Touchscreen glitches and interior rattles', 'What Car? owners have reported software glitches in the central touchscreen, such as frozen displays and faulty warning lights, plus irritating rattles from the dashboard and seats.', 'editorial', 'https://www.whatcar.com/tesla/model-3/hatchback/used-review/n22340/reliability', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Tesla' AND c.model = 'Model 3' AND c.generation = '2017'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Touchscreen glitches and interior rattles');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Suspension recall (December 2021)', 'One of the Model 3''s recalls, issued in December 2021, was because some cars left the factory with faulty suspension. Check with Tesla that any recall work has been done.', 'editorial', 'https://www.autoexpress.co.uk/tesla/model-3/358422/used-tesla-model-3-mk1-2019-date-review-first-tesla-masses', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Tesla' AND c.model = 'Model 3' AND c.generation = '2017'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Suspension recall (December 2021)');

-- Volvo XC60 Mk2  (batch4/volvo-xc60-mk2.json)
UPDATE public.cars SET
  year_start = 2017,
  year_end = NULL,
  body_type = 'SUV',
  engine_options = $rm$[{"name":"D4","power_bhp":187,"fuel":"Diesel","gearbox":null},{"name":"D5","power_bhp":232,"fuel":"Diesel","gearbox":null},{"name":"T5","power_bhp":250,"fuel":"Petrol","gearbox":null},{"name":"T8 Twin Engine","power_bhp":401,"fuel":"Plug-in hybrid","gearbox":"8-speed auto"},{"name":"B4 diesel","power_bhp":194,"fuel":"Diesel","gearbox":null},{"name":"B5 petrol","power_bhp":247,"fuel":"Petrol","gearbox":null},{"name":"B5 diesel","power_bhp":232,"fuel":"Diesel","gearbox":null},{"name":"B6 petrol","power_bhp":296,"fuel":"Petrol","gearbox":null}]$rm$::jsonb,
  summary = 'Second-generation XC60, on sale from July 2017, a premium SUV with 2.0-litre diesel and petrol engines, mild hybrids and plug-in hybrids; roomy, comfortable and very safe, with strong owner ratings for quality.',
  source_url = 'https://www.autoexpress.co.uk/volvo/xc60/356083/used-volvo-xc60-mk2-2017-date-review'
WHERE make = 'Volvo' AND model = 'XC60' AND generation = 'Mk2';

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Plug-in hybrid rear electric drive (ERAD) faults', 'On plug-in hybrids, listen for whining, grinding or knocking from the rear in electric mode, and watch for hesitation or hybrid warnings. What Car? says some ERAD faults can be fixed by replacing parts, but a full replacement can cost £9,000-£10,000, or around £3,000-£4,000 at a specialist.', 'editorial', 'https://www.whatcar.com/volvo/xc60/4x4/used-review/n978/reliability', '2026-12-16'::date, 9000, 10000, 'https://www.whatcar.com/volvo/xc60/4x4/used-review/n978/reliability'
FROM public.cars c
WHERE c.make = 'Volvo' AND c.model = 'XC60' AND c.generation = 'Mk2'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Plug-in hybrid rear electric drive (ERAD) faults');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Petrol engines burning oil', 'Autocar says petrol XC60s can burn oil, from causes such as faulty piston rings, worn seals or a damaged head gasket. Look for blue smoke, and Autocar also lists broken pistons and injection faults.', 'editorial', 'https://www.autocar.co.uk/car-review/volvo/xc60-2017-2024/reliability', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Volvo' AND c.model = 'XC60' AND c.generation = 'Mk2'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Petrol engines burning oil');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Electrical and software glitches', 'What Car? says some owners have reported electrical and software faults, so check that all the equipment works, including the infotainment, parking sensors, electric handbrake and driver aids. Autocar mentions the handbrake switching on by itself.', 'editorial', 'https://www.whatcar.com/volvo/xc60/4x4/used-review/n978/reliability', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Volvo' AND c.model = 'XC60' AND c.generation = 'Mk2'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Electrical and software glitches');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Inlet manifold recall', 'Volvo recalled some XC60s built up to September 2018 in October 2019 because the plastic engine inlet manifold could melt. Auto Express advises making sure this recall has been done.', 'editorial', 'https://www.autoexpress.co.uk/volvo/xc60/356083/used-volvo-xc60-mk2-2017-date-review', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Volvo' AND c.model = 'XC60' AND c.generation = 'Mk2'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Inlet manifold recall');

INSERT INTO public.car_faults (car_id, title, description, source, source_url, last_checked, typical_cost_low, typical_cost_high, cost_source_url)
SELECT c.id, 'Autonomous emergency braking recall', 'A March 2020 recall covered cars built between February 2019 and March 2020 with problems in the autonomous emergency braking system. Autocar also notes a 2020 recall for an emergency braking fault.', 'editorial', 'https://www.autoexpress.co.uk/volvo/xc60/356083/used-volvo-xc60-mk2-2017-date-review', '2026-12-16'::date, NULL, NULL, NULL
FROM public.cars c
WHERE c.make = 'Volvo' AND c.model = 'XC60' AND c.generation = 'Mk2'
  AND NOT EXISTS (SELECT 1 FROM public.car_faults x WHERE x.car_id = c.id AND x.title = 'Autonomous emergency braking recall');

-- Safety check: abort (roll back) if any page did not match exactly one existing car.
DO $chk$
DECLARE missing text;
BEGIN
  SELECT string_agg(v.make || ' ' || v.model || ' ' || v.generation, ', ') INTO missing
  FROM (VALUES
    ('Land Rover', 'Defender', '90/110 Td5'),
    ('Land Rover', 'Discovery', 'Series 1'),
    ('Land Rover', 'Range Rover', 'Classic'),
    ('Land Rover', 'Range Rover Evoque', 'L538'),
    ('Peugeot', '208', 'Mk1'),
    ('Suzuki', 'Jimny', 'SN413 (Mk2)'),
    ('Tesla', 'Model 3', '2017'),
    ('Volvo', 'XC60', 'Mk2')
  ) AS v(make, model, generation)
  WHERE (SELECT count(*) FROM public.cars c WHERE c.make = v.make AND c.model = v.model AND c.generation = v.generation) <> 1;
  IF missing IS NOT NULL THEN RAISE EXCEPTION 'Car page not found exactly once: %', missing; END IF;
END
$chk$;

COMMIT;

-- Then run check.sql to see the counts.