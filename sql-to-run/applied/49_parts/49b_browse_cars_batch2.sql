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
