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
