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
