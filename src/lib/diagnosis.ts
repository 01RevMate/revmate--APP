// "Fix a problem": a step-by-step diagnosis that works with no AI and no
// account. Pick what's happening, answer a few tap-to-answer questions, and
// each answer adds evidence for the likely causes. The top causes come back
// with how urgent they are, a rough UK price and something to check yourself.
//
// It's a guide, not a guarantee: the result page always says so, offers the
// AI follow-up when it's switched on, and hands over to the community or a
// mechanic when it isn't sure.

export type Urgency = "stop" | "soon" | "monitor";

/** What drives the car. Causes, questions and answers can be limited to some. */
export type Powertrain = "petrol" | "diesel" | "hybrid" | "electric";

/** Confirmed gearbox. "auto" is a conventional automatic (torque converter or CVT). */
export type Gearbox = "manual" | "auto" | "dsg";

/** Needs a petrol or diesel engine (hybrids have one too). */
const ICE: Powertrain[] = ["petrol", "diesel", "hybrid"];
const DIESEL: Powertrain[] = ["diesel"];
const EV: Powertrain[] = ["electric"];
const ALL: Powertrain[] = ["petrol", "diesel", "hybrid", "electric"];

export type Cause = {
  id: string;
  /** Only for these powertrains (all when unset). */
  fits?: Powertrain[];
  name: string;
  /** ISSUE_SYSTEMS id, so community posts and fixes line up. */
  system: string;
  urgency: Urgency;
  /** Rough UK garage price, parts and labour. */
  cost: string;
  explain: string;
  check: string;
  /** Starting weight before any answers (how common it is). */
  prior?: number;
  /** Only for these confirmed gearboxes (any when unset or unknown). */
  gearbox?: Gearbox[];
  /** Wording for one kind of car, e.g. no spark plugs on a diesel. */
  byPower?: Partial<
    Record<Powertrain, Partial<Pick<Cause, "name" | "explain" | "check" | "cost">>>
  >;
};

/** Dashboard warning-light pictures (see src/components/DashIcon.tsx). */
export type DashSymbol =
  | "engine"
  | "oil"
  | "battery"
  | "temp"
  | "brake"
  | "abs"
  | "airbag"
  | "tyre"
  | "dpf"
  | "glow"
  | "ev_check"
  | "turtle"
  | "oil_level"
  | "pads"
  | "steering"
  | "epb"
  | "traction"
  | "epc"
  | "gearbox"
  | "key"
  | "bulb"
  | "service"
  | "info";

export type Option = {
  id: string;
  /** Only for these powertrains (all when unset). */
  fits?: Powertrain[];
  label: string;
  emoji?: string;
  /** Shown as the real dashboard light instead of the emoji. */
  dash?: DashSymbol;
  /** Evidence added to each cause when picked. */
  weights?: Record<string, number>;
  /** Questions to skip after this answer. */
  skip?: string[];
  /** This answer alone means stop driving. */
  danger?: string;
  /** On a narrowing question: other causes that can still explain this answer. */
  also?: string[];
  /** Causes this answer rules out completely. */
  excludes?: string[];
  /** This answer means only these causes are possible (and clears warnings). */
  only?: string[];
};

export type Question = {
  id: string;
  fits?: Powertrain[];
  text: string;
  help?: string;
  /**
   * Picking an option here limits the results to the causes that option points
   * to (plus its `also`), so a later answer such as "Flashing" can't bring in a
   * misfire when the red brake light was picked.
   */
  narrows?: boolean;
  /** Only asked when an earlier answer is one of these, e.g. { what: ["wont_charge"] }. */
  askIf?: Record<string, string[]>;
  /** "Not sure" here means we can't narrow it down without another clue. */
  key?: boolean;
  options: Option[];
};

/** Shown before any cause, whatever the answers or AI say. */
export type Safety = { text: string; urgency: Urgency; fits?: Powertrain[] };

export type Area = {
  id: string;
  fits?: Powertrain[];
  label: string;
  emoji: string;
  blurb: string;
  system: string;
  causes: Cause[];
  questions: Question[];
  safety?: Safety[];
  /** The one clue that helps most when the answers were all "Not sure". */
  clue?: string;
};

export const URGENCY_LABEL: Record<Urgency, { title: string; tone: string }> = {
  stop: { title: "Stop driving — get it checked first", tone: "danger" },
  soon: { title: "Book it in soon", tone: "warn" },
  monitor: { title: "Keep an eye on it", tone: "ok" },
};

const NOT_SURE: Option = { id: "not_sure", label: "Not sure", emoji: "🤷" };

export const AREAS: Area[] = [
  {
    id: "leak",
    clue: "What colour is the fluid, and is it near a wheel, under the engine or at the back? Dab some on white kitchen roll to see the colour.",
    label: "Leak or puddle",
    emoji: "💧",
    blurb: "Drips or a puddle under the car",
    system: "engine",
    causes: [
      {
        id: "coolant_leak",
        name: "Coolant leak (hose, radiator or water pump)",
        system: "cooling",
        urgency: "soon",
        cost: "£80–£450",
        explain:
          "Coolant keeps the engine from overheating. A leak lets the level drop, which can lead to overheating.",
        check:
          "With the engine cold, look at the coolant tank level. Look for crusty green, pink or orange marks on hoses and the radiator.",
        prior: 2,
      },
      {
        id: "oil_leak",
        fits: ICE,
        name: "Engine oil leak (gasket or seal)",
        system: "engine",
        urgency: "soon",
        cost: "£60–£600",
        explain:
          "Usually a tired rocker cover gasket, sump gasket or oil seal. Small leaks are common on older cars; big ones can starve the engine.",
        check:
          "Check the dipstick. Look for wet, dark, oily patches around the top and bottom of the engine.",
        prior: 2,
      },
      {
        id: "ac_water",
        name: "Air-con condensation (normal)",
        system: "other",
        urgency: "monitor",
        cost: "£0",
        explain:
          "Clear water dripping near the front footwell after using air-con or on a warm day is normal.",
        check:
          "Touch it: clear, no smell, not slippery = water. It should dry up after the car's been parked.",
        prior: 2,
      },
      {
        id: "brake_fluid",
        name: "Brake fluid leak",
        system: "brakes",
        urgency: "stop",
        cost: "£60–£250",
        explain: "Brake fluid leaks can make the brakes fail. Don't drive it.",
        check:
          "Look at the brake fluid reservoir under the bonnet. If it's below MIN, or the pedal feels soft, don't drive.",
        prior: 0.5,
      },
      {
        id: "trans_fluid",
        name: "Gearbox or power-steering fluid leak",
        system: "gearbox",
        urgency: "soon",
        cost: "£100–£500",
        explain:
          "Red or brown oily fluid from the middle or front of the car is often gearbox or power-steering fluid.",
        check:
          "Check the power-steering reservoir if your car has one. Heavy steering or whining on full lock is a clue.",
        prior: 0.8,
      },
      {
        id: "screenwash",
        name: "Screenwash leak",
        system: "other",
        urgency: "monitor",
        cost: "£20–£80",
        explain: "A split washer bottle or pipe. Annoying, not dangerous.",
        check: "Fill the washer bottle and see if it empties quickly.",
        prior: 0.8,
      },
      {
        id: "fuel_leak",
        fits: ICE,
        name: "Fuel leak",
        system: "fuel",
        urgency: "stop",
        cost: "£80–£400",
        explain: "A fuel leak is a fire risk. Don't start or drive the car.",
        check:
          "A strong smell of petrol or diesel around the car is enough. Don't smoke near it; call a mechanic or breakdown cover.",
        prior: 0.4,
      },
      {
        id: "exhaust_water",
        fits: ICE,
        name: "Water from the exhaust (normal)",
        system: "exhaust",
        urgency: "monitor",
        cost: "£0",
        explain:
          "Drips from the exhaust tailpipe on short trips or cold days are normal condensation.",
        check: "Clear water from the tailpipe that stops once the car's warm.",
        prior: 0.8,
      },
    ],
    questions: [
      {
        id: "colour",
        key: true,
        text: "What colour is it?",
        help: "Dab it with kitchen roll to see the colour.",
        options: [
          {
            id: "clear_water",
            label: "Clear like water, no smell",
            emoji: "💧",
            weights: { ac_water: 5, exhaust_water: 3, screenwash: 1 },
          },
          {
            id: "green_pink",
            label: "Green, pink, orange or yellow, sweet smell",
            emoji: "🟢",
            weights: { coolant_leak: 6 },
          },
          {
            id: "brown_black",
            label: "Brown or black and oily",
            emoji: "🟤",
            weights: { oil_leak: 6, trans_fluid: 1 },
          },
          {
            id: "red",
            label: "Red or reddish and oily",
            emoji: "🔴",
            weights: { trans_fluid: 5, coolant_leak: 1 },
          },
          {
            id: "blue",
            label: "Blue and watery",
            emoji: "🔵",
            weights: { screenwash: 6, coolant_leak: 1 },
          },
          {
            id: "slippery_clear",
            label: "Clear or yellow-brown, slippery, near a wheel",
            emoji: "⚠️",
            weights: { brake_fluid: 7 },
            danger: "Brake fluid near a wheel can mean the brakes could fail.",
          },
          {
            id: "smells_fuel",
            fits: ICE,
            label: "Smells of petrol or diesel",
            emoji: "⛽",
            weights: { fuel_leak: 8 },
            danger: "A fuel leak is a fire risk.",
          },
          NOT_SURE,
        ],
      },
      {
        id: "where",
        text: "Where is the puddle?",
        options: [
          {
            id: "front_middle",
            fits: ICE,
            label: "Under the engine (front, middle)",
            weights: { oil_leak: 2, coolant_leak: 2 },
          },
          {
            id: "front_ev",
            fits: EV,
            label: "Under the front (bonnet area)",
            weights: { coolant_leak: 3, trans_fluid: 1 },
          },
          {
            id: "front_passenger",
            label: "Front, near the passenger footwell",
            weights: { ac_water: 3 },
          },
          { id: "near_wheel", label: "Near one wheel", weights: { brake_fluid: 3 } },
          { id: "middle", label: "Middle of the car", weights: { trans_fluid: 2, fuel_leak: 1 } },
          {
            id: "back",
            fits: ICE,
            label: "At the back / under the exhaust",
            weights: { exhaust_water: 3, fuel_leak: 1 },
          },
          NOT_SURE,
        ],
      },
      {
        id: "when",
        text: "When do you notice it?",
        options: [
          {
            id: "after_ac",
            label: "After using air-con or on a hot day",
            weights: { ac_water: 4 },
          },
          {
            id: "always",
            label: "Every time it's parked",
            weights: { oil_leak: 1, coolant_leak: 1 },
          },
          {
            id: "level_dropping",
            label: "A fluid level keeps dropping",
            weights: { coolant_leak: 2, oil_leak: 2, brake_fluid: 2 },
          },
          {
            id: "short_trips",
            fits: ICE,
            label: "After short trips or cold mornings",
            weights: { exhaust_water: 3 },
          },
          NOT_SURE,
        ],
      },
    ],
  },
  {
    id: "warning_light",
    clue: "Which light is it, and is it red or amber? Type the message on the dash or take a photo of the light. Red means stop when safe; amber means get it checked.",
    label: "Warning light",
    emoji: "🚨",
    blurb: "Something lit up on the dashboard",
    system: "electrical",
    causes: [
      {
        id: "misfire",
        fits: ICE,
        name: "Engine misfire",
        system: "engine",
        urgency: "stop",
        cost: "£80–£600",
        explain:
          "A flashing engine light usually means a misfire, which can damage the engine and exhaust if you keep driving.",
        check:
          "Does the engine shake at idle or feel down on power? Ease off and get it read with a code reader.",
        prior: 1,
        byPower: {
          petrol: {
            name: "Engine misfire (coil pack or spark plug)",
            cost: "£80–£300",
            explain:
              "A flashing engine light usually means a misfire, which can damage the catalytic converter if you keep driving.",
          },
          hybrid: {
            name: "Engine misfire (coil pack or spark plug)",
            cost: "£80–£300",
            explain:
              "A flashing engine light usually means a misfire, which can damage the catalytic converter if you keep driving.",
          },
          diesel: {
            name: "Engine misfire (injector or fuelling)",
            cost: "£150–£800",
            explain:
              "Diesels have no spark plugs. A diesel misfire is usually a faulty injector, a fuelling fault or, when cold, a glow plug.",
            check:
              "Does it run rough at idle, knock or smoke? Get the codes read; a garage can test the injectors.",
          },
        },
      },
      {
        id: "engine_sensor",
        fits: ICE,
        name: "Engine sensor or emissions fault",
        system: "engine",
        urgency: "soon",
        cost: "£60–£300",
        explain:
          "A steady engine light is often a sensor (oxygen, MAF, EGR). Usually safe to drive gently to a garage, but it's an MOT fail while it's on.",
        check:
          "Get the fault code read; many garages and parts shops do it cheaply. A loose fuel cap can also trigger it.",
        prior: 2,
        byPower: {
          diesel: {
            explain:
              "A steady engine light on a diesel is often a sensor or emissions part (EGR, MAF, DPF pressure sensor, NOx sensor). Usually safe to drive gently to a garage, but it's an MOT fail while it's on.",
            check: "Get the fault code read; many garages and parts shops do it cheaply.",
          },
        },
      },
      {
        id: "oil_pressure",
        fits: ICE,
        name: "Low oil pressure",
        system: "engine",
        urgency: "stop",
        cost: "£0–£1,500",
        explain:
          "The red oil-can light means the engine isn't getting enough oil pressure. Driving on can wreck the engine in minutes.",
        check:
          "Stop safely, switch off, wait 5 minutes, check the dipstick. Don't drive if the light stays on.",
        prior: 0.6,
      },
      {
        id: "charging",
        fits: ICE,
        name: "Charging fault (alternator or belt)",
        system: "electrical",
        urgency: "stop",
        cost: "£150–£450",
        explain:
          "A battery light that stays on with the engine running means the battery isn't being charged. The car can cut out when the battery runs down, and lights and power steering can go with it. If the belt has snapped, the water pump may have stopped too.",
        check:
          "Pull over as soon as it's safe, switch off and call breakdown cover. A garage or patrol can test the alternator and belt.",
        prior: 1,
      },
      {
        id: "overheat_light",
        fits: ICE,
        name: "Engine overheating",
        system: "cooling",
        urgency: "stop",
        cost: "£50–£1,500",
        explain:
          "A red temperature light means the engine is too hot. Keep driving and it can blow the head gasket.",
        check:
          "Pull over and switch off. Don't open the coolant cap when hot. Check the level once cold.",
        prior: 0.6,
      },
      {
        id: "brake_warning",
        name: "Low brake fluid or brake system fault",
        system: "brakes",
        urgency: "stop",
        cost: "£0–£250",
        explain:
          "The red brake ( ! ) light means the handbrake is on, the brake fluid is low, or the brake system has a fault. Low fluid usually means worn pads or a leak.",
        check:
          "Make sure the handbrake is fully off. Check the brake fluid is between MIN and MAX. If it's low or the pedal feels soft, don't drive it.",
        prior: 0.8,
      },
      {
        id: "abs",
        name: "ABS sensor fault",
        system: "brakes",
        urgency: "soon",
        cost: "£60–£200",
        explain: "Normal brakes still work, but ABS (anti-lock) is off. It's an MOT fail.",
        check: "Usually a wheel speed sensor or its wiring. Get the code read.",
        prior: 0.8,
      },
      {
        id: "airbag",
        name: "Airbag system fault",
        system: "electrical",
        urgency: "soon",
        cost: "£50–£300",
        explain: "The airbags may not go off in a crash. It's an MOT fail.",
        check: "Often a seat connector under the front seat. Get it read by a garage.",
        prior: 0.6,
      },
      {
        id: "tyre_pressure",
        name: "Low tyre pressure",
        system: "tyres_wheels",
        urgency: "soon",
        cost: "£0–£30",
        explain: "One or more tyres are low, often after a cold snap or a slow puncture.",
        check:
          "Check pressures (inside the fuel flap or door shut) at a garage air machine, then reset the warning.",
        prior: 1,
      },
      {
        id: "dpf",
        fits: DIESEL,
        name: "Blocked diesel particulate filter (DPF)",
        system: "exhaust",
        urgency: "soon",
        cost: "£0–£1,000",
        explain: "Diesels doing lots of short trips clog the DPF.",
        check:
          "A 20-minute motorway drive at steady revs often clears it. If it doesn't, see a garage soon.",
        prior: 0.6,
      },
      {
        id: "glow_plug",
        fits: DIESEL,
        name: "Glow plug or engine management fault (diesel)",
        system: "engine",
        urgency: "soon",
        cost: "£100–£400",
        explain: "A flashing coil light on a diesel usually means an engine management fault.",
        check: "Get the code read. It might go into limp mode (low power).",
        prior: 0.4,
      },
      {
        id: "ev_12v",
        fits: EV,
        name: "12V battery low or not being charged",
        system: "electrical",
        urgency: "soon",
        cost: "£100–£250",
        explain:
          "EVs still have a small 12V battery that runs the computers and locks. When it's weak, all sorts of warning lights come on at once. It's the most common EV fault.",
        check:
          "If lots of lights came on together, get the 12V battery tested at a garage or parts shop.",
        prior: 2,
      },
      {
        id: "ev_system",
        fits: EV,
        name: "EV / high-voltage system fault",
        system: "electrical",
        urgency: "stop",
        cost: "£0–£2,000+",
        explain:
          "A 'Check EV system' or red car-with-! light means the car has found a fault in the high-voltage system.",
        check:
          "Stop somewhere safe, switch off for a few minutes and restart. If it comes back, get it checked by an EV-trained garage. Never touch orange cables.",
        prior: 1.5,
      },
      {
        id: "ev_turtle",
        fits: EV,
        name: "Reduced power (turtle mode)",
        system: "electrical",
        urgency: "soon",
        cost: "£0–£1,500",
        explain:
          "The car limits power when the main battery is very low, very cold or very hot, or when it finds a fault.",
        check:
          "Check the charge level. If it's charged and not freezing or very hot, get the fault codes read.",
        prior: 1,
      },
      {
        id: "oil_level",
        fits: ICE,
        name: "Engine oil level low",
        system: "engine",
        urgency: "soon",
        cost: "£10–£60",
        explain:
          "An amber oil can (often with a wavy line) means the oil level is low, not that pressure is lost. Running it low wears the engine.",
        check:
          "Park on level ground, wait 5 minutes and check the dipstick. Top up with the oil grade in your handbook, a little at a time.",
        prior: 0.6,
      },
      {
        id: "pads_worn",
        name: "Brake pads worn (wear sensor)",
        system: "brakes",
        urgency: "soon",
        cost: "£90–£300 per axle",
        explain:
          "The amber circle with dashed lines either side is the pad wear sensor. The pads are near the end and need replacing soon.",
        check:
          "Look through the wheel at the pad thickness. Book them in; the sensor usually needs replacing with the pads.",
        prior: 0.8,
      },
      {
        id: "power_steering",
        name: "Power steering fault",
        system: "steering",
        urgency: "soon",
        cost: "£0–£900",
        explain:
          "The steering wheel with ( ! ) means the power steering has a fault. The steering may go heavy. Red is more serious than amber.",
        check:
          "Stop somewhere safe, switch off for a minute and restart. If the steering is heavy, don't drive it. On older cars, check the power steering fluid.",
        prior: 0.5,
      },
      {
        id: "epb",
        name: "Electronic parking brake fault",
        system: "brakes",
        urgency: "soon",
        cost: "£0–£600",
        explain:
          "The ( P ) light with ( ! ) means the electric handbrake has a fault. It might not hold the car or might not release.",
        check:
          "Don't rely on it on hills: park in gear or in P and on the flat. A garage can read the code; it's often a rear caliper motor or the switch.",
        prior: 0.4,
      },
      {
        id: "traction",
        name: "Traction or stability control fault",
        system: "brakes",
        urgency: "soon",
        cost: "£60–£300",
        explain:
          "The car with wavy skid lines flashes briefly when it stops a wheel spinning, which is normal. If it stays on, the system is switched off or has a fault. It often shares a wheel speed sensor with ABS.",
        check:
          "Check the ESP / traction OFF button hasn't been pressed. If it stays on after a restart, get the code read.",
        prior: 0.6,
      },
      {
        id: "epc",
        fits: ICE,
        name: "Electronic throttle fault (EPC)",
        system: "engine",
        urgency: "soon",
        cost: "£40–£400",
        explain:
          "EPC is used by VW, Audi, SEAT and Skoda. It points to the throttle, accelerator pedal or brake light switch, and the car often goes into limp mode.",
        check:
          "Ask someone to check both brake lights work: a cheap brake light switch is a common cause. Then get the code read.",
        prior: 0.4,
      },
      {
        id: "gearbox",
        fits: ICE,
        name: "Gearbox fault (limp mode)",
        system: "gearbox",
        urgency: "soon",
        cost: "£0–£2,500",
        explain:
          "A gear cog with ( ! ) means the gearbox has found a fault. Automatics often hold one gear to protect themselves.",
        check:
          "Stop safely, switch off for 5 minutes and restart. Get the code read before a long drive; low fluid or a sensor is far cheaper than a rebuild.",
        prior: 0.4,
      },
      {
        id: "key_light",
        name: "Key not detected or immobiliser fault",
        system: "electrical",
        urgency: "soon",
        cost: "£5–£250",
        explain:
          "A key symbol usually means the key's battery is low or the car can't read the key. A flashing key while the car is locked and off is normal: the immobiliser is armed.",
        check:
          "Replace the key's coin battery, or try the spare key. Many cars start if you hold the key against the start button.",
        prior: 0.5,
      },
      {
        id: "bulb",
        name: "A bulb has gone",
        system: "electrical",
        urgency: "monitor",
        cost: "£5–£50",
        explain:
          "A bulb symbol with ( ! ) means one of the outside lights isn't working. It's an MOT fail and can get you pulled over.",
        check:
          "Walk round the car with the lights, indicators and brake lights on (use a shop window or a friend).",
        prior: 0.5,
      },
      {
        id: "service_due",
        name: "Service reminder (not a fault)",
        system: "other",
        urgency: "monitor",
        cost: "£0",
        explain: "A spanner symbol means a service is due by miles or time. The car isn't faulty.",
        check: "Check the service book and book one in. The garage resets the reminder afterwards.",
        prior: 0.5,
      },
      {
        id: "tpms_fault",
        name: "Tyre pressure sensor fault",
        system: "tyres_wheels",
        urgency: "soon",
        cost: "£40–£120 per sensor",
        explain:
          "If the tyre light flashes for about a minute and then stays on, the sensor system has a fault rather than a tyre being low. It's an MOT fail on most cars from 2012.",
        check:
          "Check the pressures anyway. A tyre shop can test the sensors; their batteries often die after 7–10 years.",
        prior: 0.3,
      },
      {
        id: "info_light",
        name: "Information light, not a fault",
        system: "other",
        urgency: "monitor",
        cost: "£0",
        explain:
          "Green and blue lights just show something's switched on (headlights, cruise, eco mode), and a blue thermometer means the engine's still cold. Every light comes on for a few seconds at start-up as a bulb check. Only red and amber lights that stay on are warnings.",
        check: "If you're unsure, look the symbol up on the warning-light page of the handbook.",
        prior: 0.2,
      },
    ],
    questions: [
      {
        id: "which",
        narrows: true,
        key: true,
        text: "Which light is on?",
        help: "Red means stop soon, amber means get it checked, green or blue is just information.",
        options: [
          {
            id: "engine",
            fits: ICE,
            dash: "engine",
            label: "Engine",
            emoji: "🟧",
            weights: { engine_sensor: 4, misfire: 2, dpf: 1 },
            also: ["glow_plug", "epc"],
          },
          {
            id: "oil",
            fits: ICE,
            dash: "oil",
            label: "Red oil can",
            emoji: "🛢️",
            weights: { oil_pressure: 8 },
            also: ["oil_level"],
            danger: "The red oil light can mean the engine is about to be damaged.",
          },
          {
            id: "oil_level",
            fits: ICE,
            dash: "oil_level",
            label: "Amber oil can",
            weights: { oil_level: 8 },
            also: ["oil_pressure"],
          },
          {
            id: "battery",
            fits: ICE,
            dash: "battery",
            label: "Battery",
            emoji: "🔋",
            weights: { charging: 8 },
            also: ["key_light"],
          },
          {
            id: "temp",
            fits: ICE,
            dash: "temp",
            label: "Red thermometer",
            emoji: "🌡️",
            weights: { overheat_light: 8 },
            danger: "Overheating can wreck the engine.",
          },
          {
            id: "brake",
            dash: "brake",
            label: "Red brake ( ! )",
            emoji: "🛑",
            weights: { brake_warning: 8 },
            also: ["pads_worn", "abs", "epb"],
          },
          {
            id: "pads",
            dash: "pads",
            label: "Brake pads",
            weights: { pads_worn: 8 },
            also: ["brake_warning"],
          },
          {
            id: "abs",
            dash: "abs",
            label: "ABS",
            weights: { abs: 8 },
            also: ["traction", "brake_warning"],
          },
          {
            id: "epb",
            dash: "epb",
            label: "Parking brake",
            weights: { epb: 8 },
            also: ["brake_warning"],
          },
          {
            id: "steering",
            dash: "steering",
            label: "Steering wheel !",
            weights: { power_steering: 8 },
            also: ["charging"],
          },
          {
            id: "airbag",
            dash: "airbag",
            label: "Airbag",
            weights: { airbag: 8 },
          },
          {
            id: "tyre",
            dash: "tyre",
            label: "Tyre ( ! )",
            weights: { tyre_pressure: 8, tpms_fault: 2 },
          },
          {
            id: "traction",
            dash: "traction",
            label: "Car skidding",
            weights: { traction: 8 },
            also: ["abs"],
          },
          {
            id: "epc",
            fits: ICE,
            dash: "epc",
            label: "EPC",
            weights: { epc: 8 },
            also: ["engine_sensor", "misfire"],
          },
          {
            id: "dpf",
            dash: "dpf",
            fits: DIESEL,
            label: "DPF (box with dots)",
            weights: { dpf: 8 },
            also: ["engine_sensor", "glow_plug"],
          },
          {
            id: "coil",
            dash: "glow",
            fits: DIESEL,
            label: "Coil (diesel)",
            weights: { glow_plug: 7 },
            also: ["engine_sensor"],
          },
          {
            id: "gearbox",
            fits: ICE,
            dash: "gearbox",
            label: "Gear cog !",
            weights: { gearbox: 8 },
          },
          {
            id: "ev_battery",
            fits: EV,
            dash: "battery",
            label: "Battery",
            emoji: "🔋",
            weights: { ev_12v: 8 },
            also: ["ev_system"],
          },
          {
            id: "ev_check",
            fits: EV,
            dash: "ev_check",
            label: "Car ( ! ) / Check EV",
            weights: { ev_system: 8 },
            also: ["ev_12v"],
            danger: "An EV system fault can stop the car. Get it checked before long journeys.",
          },
          {
            id: "ev_turtle_light",
            fits: EV,
            dash: "turtle",
            label: "Turtle",
            emoji: "🐢",
            weights: { ev_turtle: 8 },
            also: ["ev_system", "ev_12v"],
          },
          { id: "key", dash: "key", label: "Key", weights: { key_light: 8 } },
          { id: "bulb", dash: "bulb", label: "Bulb ( ! )", weights: { bulb: 8 } },
          { id: "service", dash: "service", label: "Spanner", weights: { service_due: 8 } },
          {
            id: "info",
            dash: "info",
            label: "Green or blue",
            weights: { info_light: 10 },
            only: ["info_light"],
            skip: ["flashing", "others", "driving"],
          },
          NOT_SURE,
        ],
      },
      {
        id: "flashing",
        text: "Is it flashing or steady?",
        options: [
          {
            id: "start_only",
            label: "Came on at start-up, went out within a few seconds and stayed off",
            weights: { info_light: 12 },
            only: ["info_light"],
            skip: ["others", "driving"],
          },
          {
            id: "flashing",
            label: "Flashing",
            weights: { misfire: 6, glow_plug: 2, tpms_fault: 6, traction: 1 },
          },
          {
            id: "flash_then_steady",
            label: "Flashes for a minute, then stays on",
            weights: { tpms_fault: 8, glow_plug: 1 },
          },
          {
            id: "steady",
            label: "Stays on with the engine running",
            weights: { engine_sensor: 2, tyre_pressure: 2, traction: 1 },
          },
          {
            id: "comes_goes",
            label: "Comes and goes",
            weights: { engine_sensor: 1, abs: 1, ev_12v: 1 },
          },
          NOT_SURE,
        ],
      },
      {
        id: "others",
        text: "Did other lights come on with it?",
        help: "Lights that come on together often share one cause.",
        options: [
          { id: "just_one", label: "No, just this one" },
          {
            id: "brake_abs",
            label: "Red brake and ABS together",
            weights: { brake_warning: 6, abs: 2 },
            danger:
              "Red brake and ABS lights together can mean the brakes aren't balanced front to rear.",
          },
          {
            id: "abs_traction",
            label: "ABS and traction (skidding car) together",
            weights: { abs: 4, traction: 4 },
          },
          {
            id: "lots",
            label: "Lots of lights at once",
            weights: { charging: 5, ev_12v: 6, power_steering: 1 },
          },
          NOT_SURE,
        ],
      },
      {
        id: "driving",
        text: "How does the car drive?",
        options: [
          {
            id: "normal",
            label: "Seems normal",
            weights: {
              engine_sensor: 2,
              tyre_pressure: 1,
              abs: 1,
              airbag: 1,
              ev_12v: 1,
              bulb: 1,
              service_due: 1,
            },
          },
          {
            id: "no_power",
            label: "Down on power / limp mode",
            weights: { dpf: 3, glow_plug: 2, misfire: 1, ev_turtle: 4, epc: 4, gearbox: 2 },
          },
          { id: "shaking", fits: ICE, label: "Shaking or running rough", weights: { misfire: 5 } },
          {
            id: "heavy_steering",
            label: "Steering feels heavy",
            weights: { power_steering: 7, charging: 1 },
            danger: "Heavy steering can make the car hard to control.",
          },
          {
            id: "stuck_gear",
            fits: ICE,
            label: "Stuck in one gear or jerky changes",
            weights: { gearbox: 7 },
          },
          {
            id: "pulls_brake",
            label: "Brake pedal soft or car pulls when braking",
            weights: { brake_warning: 5 },
            danger: "A soft brake pedal means the brakes could fail.",
          },
          {
            id: "dim_lights",
            label: "Lights dim or electrics acting up",
            weights: { charging: 4, ev_12v: 4 },
          },
          {
            id: "wont_start",
            label: "Hard to start or key not found",
            weights: { key_light: 5, ev_12v: 2, charging: 1 },
          },
          NOT_SURE,
        ],
      },
    ],
  },
  {
    id: "noise",
    label: "Strange noise",
    emoji: "🔊",
    blurb: "Squeals, knocks, grinding or rattles",
    system: "suspension",
    clue: "Tell us the sound, whether the car was stationary or moving, and whether it is new or getting worse.",
    causes: [
      {
        id: "brake_pads",
        name: "Worn brake pads or discs",
        system: "brakes",
        urgency: "soon",
        cost: "£90–£300 per axle",
        explain:
          "Squealing when braking is often the pad wear indicator. Grinding means metal on metal: get it done now.",
        check: "Look through the wheel at the pad thickness. Lip on the disc edge = worn.",
        prior: 2,
      },
      {
        id: "cv_joint",
        name: "Worn CV joint (driveshaft)",
        system: "suspension",
        urgency: "soon",
        cost: "£100–£300",
        explain:
          "A clicking or knocking when turning at low speed, especially on full lock, is the classic CV joint sign.",
        check:
          "Tell the garage if the clicking happens on turns. Have the driveshaft and rubber boots inspected.",
        prior: 1,
      },
      {
        id: "suspension",
        name: "Worn suspension part (drop link, bush or spring)",
        system: "suspension",
        urgency: "soon",
        cost: "£60–£350",
        explain:
          "Clunks over bumps and speed humps usually come from drop links, bushes or a broken spring.",
        check: "Push down hard on each corner. Listen for a clunk; look for a snapped coil spring.",
        prior: 2,
      },
      {
        id: "engine_knock",
        fits: ICE,
        name: "Possible engine mechanical or lubrication fault",
        system: "engine",
        urgency: "stop",
        cost: "Inspection needed before quoting",
        explain:
          "A new knock from a running engine is different from a belt squeal. Several mechanical, lubrication and combustion faults can sound similar. The description alone cannot identify the part.",
        check:
          "If the knock is heavy, persistent or new, switch off when safely parked and arrange professional inspection. Don't run or rev the engine to reproduce it.",
        prior: 0,
      },
      {
        id: "start_clunk",
        fits: ICE,
        name: "Possible starter, mount or drivetrain movement",
        system: "engine",
        urgency: "soon",
        cost: "Inspection needed before quoting",
        explain:
          "A single clunk as an engine starts or shuts off can have a different cause from a continuous rhythmic engine knock. A description is not enough to confirm which component.",
        check:
          "Tell the garage whether it was a single clunk or continued while running. Do not repeat a concerning noise to test it.",
        prior: 0,
      },
      {
        id: "aux_belt",
        fits: ICE,
        name: "Slipping auxiliary (fan) belt",
        system: "engine",
        urgency: "soon",
        cost: "£60–£180",
        explain:
          "A squeal on cold starts or when revving is often the belt that drives the alternator and air-con.",
        check:
          "Have the belt and pulleys inspected with the engine off. Do not reach near moving belts.",
        prior: 1.5,
      },
      {
        id: "wheel_bearing",
        name: "Wheel bearing",
        system: "suspension",
        urgency: "soon",
        cost: "£120–£300",
        explain:
          "A droning or roaring hum that rises with speed and changes when you steer left or right.",
        check:
          "Tell the garage whether the noise changed with road speed or on normal bends. Do not deliberately swerve to test it.",
        prior: 1,
      },
      {
        id: "heat_shield",
        fits: ICE,
        name: "Loose exhaust heat shield",
        system: "exhaust",
        urgency: "monitor",
        cost: "£20–£80",
        explain: "A tinny rattle underneath, especially at certain revs or over bumps.",
        check: "With the car cold and parked, tap the exhaust and its shields.",
        prior: 1.5,
      },
      {
        id: "timing_chain",
        fits: ICE,
        name: "Stretched timing chain",
        system: "engine",
        urgency: "stop",
        cost: "£500–£1,500",
        explain:
          "A rattle for a few seconds on a cold start can be a stretched timing chain. If it fails, the engine can be badly damaged.",
        check:
          "Describe the cold-start rattle to a garage. Avoid repeated starts to reproduce a concerning noise.",
        prior: 0.5,
      },
      {
        id: "low_oil_tick",
        fits: ICE,
        name: "Low oil or noisy tappets",
        system: "engine",
        urgency: "soon",
        cost: "£10–£400",
        explain: "A ticking from the top of the engine that speeds up with revs.",
        check:
          "With the vehicle safely parked and engine off, follow the handbook for checking oil level. A warning or persistent noise needs professional inspection.",
        prior: 1,
      },
      {
        id: "turbo_noise",
        fits: ICE,
        name: "Turbo or boost leak (turbo engines)",
        system: "engine",
        urgency: "soon",
        cost: "£80–£1,500",
        explain:
          "A whistle, whoosh or siren-like whine that rises as you accelerate and boost builds usually comes from the turbo or a split boost pipe. A boost leak often brings a hiss and less power; a worn turbo gets louder over time and can bring smoke.",
        check:
          "Does it only come with load (accelerating), not when you rev it parked? Look for a split or oily boost hose. A garage can check for shaft play in the turbo. If it suddenly gets loud with smoke or power loss, stop when it's safe.",
        prior: 0.6,
      },
      {
        id: "gearbox_whine",
        name: "Gearbox or differential whine",
        system: "gearbox",
        urgency: "soon",
        cost: "£80–£1,200",
        explain: "A whine that changes with speed or gear, not with engine revs.",
        check: "Does it change when you dip the clutch or go into neutral?",
        prior: 0.6,
      },
      {
        id: "ev_motor",
        fits: EV,
        name: "Motor or reduction gear bearing",
        system: "engine",
        urgency: "soon",
        cost: "£300–£1,500",
        explain:
          "EVs are quiet, so a whine or hum that rises with speed often comes from the motor or its single-speed gearbox bearings.",
        check:
          "Note the speed it starts at and whether it changes when you lift off. Then get it checked by an EV-trained garage.",
        prior: 1,
      },
      {
        id: "ev_sound",
        fits: EV,
        name: "Pedestrian warning sound (normal)",
        system: "other",
        urgency: "monitor",
        cost: "£0",
        explain:
          "EVs play a humming sound at low speed so people can hear them coming. It's meant to be there.",
        check:
          "Does it only happen under about 20 mph and stop above that? That's the warning sound.",
        prior: 1,
      },
    ],
    questions: [
      {
        id: "sound",
        text: "What does it sound like?",
        key: true,
        help: "Choose the closest sound. A deep knock is not the same as a high-pitched squeal.",
        options: [
          {
            id: "squeal",
            label: "Squeal or screech",
            emoji: "📢",
            weights: { brake_pads: 3, aux_belt: 6 },
            excludes: ["engine_knock", "start_clunk", "timing_chain"],
          },
          {
            id: "grind",
            label: "Grinding",
            emoji: "⚙️",
            weights: { brake_pads: 5, wheel_bearing: 1 },
            excludes: ["aux_belt"],
          },
          {
            id: "knock",
            label: "Deep or rhythmic knock",
            emoji: "🔨",
            weights: { engine_knock: 5, suspension: 3, cv_joint: 3 },
            excludes: ["aux_belt", "turbo_noise", "ev_sound", "heat_shield"],
          },
          {
            id: "clunk",
            label: "Single clunk or click",
            emoji: "🔧",
            weights: { start_clunk: 4, suspension: 4, cv_joint: 4 },
            excludes: ["aux_belt", "turbo_noise", "ev_sound"],
          },
          {
            id: "rattle",
            label: "Rattle",
            emoji: "🥫",
            weights: { heat_shield: 4, timing_chain: 4 },
            excludes: ["aux_belt"],
          },
          {
            id: "hum",
            label: "Hum, drone or roar",
            emoji: "🐝",
            weights: { wheel_bearing: 5, gearbox_whine: 1, ev_motor: 3 },
            excludes: ["aux_belt", "engine_knock", "timing_chain"],
          },
          {
            id: "whine",
            label: "Whine",
            emoji: "🎵",
            weights: { gearbox_whine: 4, turbo_noise: 2 },
            excludes: ["aux_belt", "engine_knock"],
          },
          {
            id: "whistle",
            fits: ICE,
            label: "Whistle, whoosh or siren",
            emoji: "🌬️",
            weights: { turbo_noise: 7 },
            excludes: ["aux_belt", "engine_knock", "timing_chain"],
          },
          {
            id: "tick",
            fits: ICE,
            label: "Ticking or tapping",
            emoji: "⏱️",
            weights: { low_oil_tick: 5 },
            excludes: ["aux_belt"],
          },
          NOT_SURE,
        ],
      },
      {
        id: "when",
        text: "When do you hear it?",
        help: "Think about what you already noticed. Don't start, rev or drive the car just to test a noise.",
        options: [
          {
            id: "braking",
            label: "When braking",
            weights: { brake_pads: 6 },
            excludes: ["start_clunk"],
          },
          {
            id: "turning",
            label: "When turning",
            weights: { cv_joint: 5, wheel_bearing: 1 },
            excludes: ["start_clunk"],
          },
          {
            id: "bumps",
            label: "Over bumps",
            weights: { suspension: 5, heat_shield: 2 },
            excludes: ["start_clunk"],
          },
          {
            id: "cold_start",
            fits: ICE,
            label: "Cold start / first few seconds",
            weights: {
              timing_chain: 5,
              aux_belt: 2,
              low_oil_tick: 2,
              engine_knock: 3,
              start_clunk: 2,
            },
            excludes: ["wheel_bearing", "cv_joint", "suspension", "brake_pads", "ev_sound"],
          },
          {
            id: "startup",
            fits: ICE,
            label: "Starting or switching off",
            weights: { start_clunk: 5, engine_knock: 3, timing_chain: 2, aux_belt: 1 },
            excludes: ["wheel_bearing", "cv_joint", "suspension", "brake_pads", "ev_sound"],
          },
          {
            id: "idle",
            fits: ICE,
            label: "Idling while parked",
            weights: { engine_knock: 5, low_oil_tick: 3, timing_chain: 2, heat_shield: 2 },
            excludes: [
              "wheel_bearing",
              "cv_joint",
              "suspension",
              "brake_pads",
              "ev_sound",
              "start_clunk",
            ],
          },
          {
            id: "speed",
            label: "At speed, getting louder",
            weights: { wheel_bearing: 4, gearbox_whine: 2, ev_motor: 3 },
            excludes: ["start_clunk"],
          },
          {
            id: "revving",
            fits: ICE,
            label: "Revving while stationary",
            weights: {
              aux_belt: 2,
              heat_shield: 2,
              low_oil_tick: 2,
              engine_knock: 4,
              turbo_noise: 1,
            },
            excludes: [
              "wheel_bearing",
              "cv_joint",
              "suspension",
              "brake_pads",
              "ev_sound",
              "start_clunk",
            ],
          },
          {
            id: "accelerating",
            label: "Accelerating / under load",
            weights: { turbo_noise: 5, engine_knock: 2, gearbox_whine: 2, ev_motor: 2 },
            excludes: ["start_clunk"],
          },
          {
            id: "low_speed",
            fits: EV,
            label: "Only at low speed (under 20 mph)",
            weights: { ev_sound: 6 },
          },
          NOT_SURE,
        ],
      },
      {
        id: "where",
        text: "Where does it seem to come from?",
        options: [
          {
            id: "wheel",
            label: "A wheel",
            weights: { brake_pads: 2, wheel_bearing: 2, cv_joint: 2, suspension: 1 },
          },
          {
            id: "engine_bay",
            fits: ICE,
            label: "The engine",
            weights: {
              aux_belt: 1,
              timing_chain: 2,
              low_oil_tick: 2,
              turbo_noise: 1,
              engine_knock: 2,
              start_clunk: 1,
            },
          },
          { id: "underneath", label: "Underneath", weights: { heat_shield: 3, gearbox_whine: 1 } },
          {
            id: "front_motor",
            fits: EV,
            label: "Front, under the bonnet",
            weights: { ev_motor: 3, gearbox_whine: 1 },
          },
          NOT_SURE,
        ],
      },
      {
        id: "severity",
        text: "Any of these warning signs?",
        help: "Select the most serious one you've already noticed. If you're unsure, don't assume it's safe.",
        options: [
          {
            id: "oil_warning",
            fits: ICE,
            label: "Red oil pressure warning while running",
            dash: "oil",
            danger:
              "Stop safely and switch off the engine. Do not restart until the oil-pressure fault is checked.",
          },
          {
            id: "heavy_knock",
            label: "Heavy, persistent or suddenly worse knocking",
            danger:
              "Stop safely, switch off and arrange professional help. Don't continue driving or reproduce the noise.",
          },
          {
            id: "warning_power",
            label: "Warning light, smoke, overheating or loss of power",
            danger: "Stop when safe and get professional advice before continuing.",
          },
          { id: "brief", label: "Brief noise, then it goes away", weights: { start_clunk: 1 } },
          { id: "none", label: "None of these" },
          NOT_SURE,
        ],
      },
    ],
  },
  {
    id: "smoke",
    label: "Smoke or smell",
    emoji: "💨",
    blurb: "Smoke from the exhaust or a strange smell",
    system: "exhaust",
    causes: [
      {
        id: "head_gasket",
        fits: ICE,
        name: "Head gasket or coolant burning",
        system: "engine",
        urgency: "stop",
        cost: "£600–£1,500",
        explain:
          "Thick white sweet-smelling smoke that doesn't clear once warm can mean coolant is getting into the engine.",
        check:
          "Is the coolant level dropping with no visible leak? Mayonnaise-like gunk under the oil cap is another sign.",
        prior: 0.7,
      },
      {
        id: "burning_oil",
        fits: ICE,
        name: "Burning oil (worn seals or turbo)",
        system: "engine",
        urgency: "soon",
        cost: "£100–£1,500",
        explain:
          "Blue-grey smoke, especially on start-up or when accelerating, means oil is being burnt.",
        check: "Check how fast the oil level drops between top-ups.",
        prior: 1,
      },
      {
        id: "rich_fuel",
        fits: ICE,
        name: "Running rich (injectors, sensor, turbo or DPF)",
        system: "fuel",
        urgency: "soon",
        cost: "£80–£900",
        explain:
          "Black smoke means too much fuel is being burnt. Common on diesels when accelerating hard.",
        check: "Get the fault codes read. A dirty air filter can contribute.",
        prior: 1,
      },
      {
        id: "condensation",
        fits: ICE,
        name: "Condensation (normal)",
        system: "exhaust",
        urgency: "monitor",
        cost: "£0",
        explain:
          "Thin white vapour on cold mornings that disappears once the car's warm is normal.",
        check: "Does it vanish after 10 minutes of driving? Then it's fine.",
        prior: 2,
      },
      {
        id: "clutch_burn",
        fits: ICE,
        name: "Slipping or overheated clutch",
        system: "gearbox",
        urgency: "soon",
        cost: "£400–£900",
        explain:
          "A burnt-paper smell after hill starts or heavy traffic is the clutch overheating.",
        check: "Do the revs rise without the car speeding up? That's a slipping clutch.",
        prior: 1,
      },
      {
        id: "electrical_burn",
        name: "Electrical fault (burning plastic)",
        system: "electrical",
        urgency: "stop",
        cost: "£50–£500",
        explain: "A burning-plastic smell can be wiring overheating: a fire risk.",
        check: "Stop, switch off and don't drive until it's checked.",
        prior: 0.5,
      },
      {
        id: "catalytic",
        fits: ICE,
        name: "Catalytic converter / fuel mixture",
        system: "exhaust",
        urgency: "soon",
        cost: "£150–£1,000",
        explain:
          "A rotten-egg smell from the exhaust points to the catalytic converter or fuel mixture.",
        check: "Often comes with an engine light. Get the codes read.",
        prior: 0.6,
      },
      {
        id: "coolant_smell",
        fits: ICE,
        name: "Coolant leaking onto the engine",
        system: "cooling",
        urgency: "soon",
        cost: "£80–£450",
        explain:
          "A sweet, syrupy smell, sometimes from the vents, means coolant is leaking somewhere hot.",
        check: "Check the coolant level when cold, and look for crusty marks on hoses.",
        prior: 1,
      },
      {
        id: "ev_battery_fault",
        fits: EV,
        name: "Main battery or charging fault",
        system: "electrical",
        urgency: "stop",
        cost: "Get it inspected",
        explain:
          "Smoke, hissing or a sharp chemical smell from underneath an electric car can mean the high-voltage battery is damaged or overheating.",
        check:
          "Don't try to check it yourself. Get everyone out, move well away and call 999 if there's smoke.",
        prior: 1,
      },
      {
        id: "brakes_hot",
        fits: ALL,
        name: "Overheated or sticking brake",
        system: "brakes",
        urgency: "soon",
        cost: "£80–£300",
        explain: "A hot, metallic smell or smoke from one wheel usually means a brake is dragging.",
        check:
          "After a short drive, carefully hold your hand near (not on) each wheel. One much hotter than the others points to that brake.",
        prior: 1,
      },
    ],
    questions: [
      {
        id: "what",
        text: "What are you seeing or smelling?",
        options: [
          {
            id: "white_thick",
            fits: ICE,
            label: "Thick white smoke, sweet smell",
            emoji: "⬜",
            weights: { head_gasket: 6, condensation: 1 },
            skip: ["smell"],
          },
          {
            id: "white_thin",
            fits: ICE,
            label: "Thin white vapour on cold mornings",
            emoji: "🌫️",
            weights: { condensation: 7 },
            skip: ["smell"],
          },
          {
            id: "blue",
            fits: ICE,
            label: "Blue or grey smoke",
            emoji: "🔵",
            weights: { burning_oil: 7 },
            skip: ["smell"],
          },
          {
            id: "black",
            fits: ICE,
            label: "Black smoke",
            emoji: "⬛",
            weights: { rich_fuel: 7 },
            skip: ["smell"],
          },
          { id: "smell_only", label: "A smell, no smoke", emoji: "👃" },
          {
            id: "underneath",
            fits: EV,
            label: "Smoke or hissing from underneath",
            weights: { ev_battery_fault: 8 },
            danger:
              "Smoke from under an electric car can mean a battery fault. Get everyone out, move away and call 999.",
          },
          NOT_SURE,
        ],
      },
      {
        id: "smell",
        text: "What does it smell like?",
        options: [
          {
            id: "burnt_paper",
            fits: ICE,
            label: "Burnt paper or carpet",
            weights: { clutch_burn: 6 },
          },
          {
            id: "plastic",
            label: "Burning plastic",
            weights: { electrical_burn: 7 },
            danger: "Burning plastic can be a wiring fire risk.",
          },
          { id: "eggs", fits: ICE, label: "Rotten eggs", weights: { catalytic: 7 } },
          {
            id: "sweet",
            fits: ICE,
            label: "Sweet and syrupy",
            weights: { coolant_smell: 6, head_gasket: 1 },
          },
          { id: "oil", fits: ICE, label: "Hot oil", weights: { burning_oil: 4 } },
          {
            id: "hot_wheel",
            fits: ALL,
            label: "Hot metal, from one wheel",
            weights: { brakes_hot: 7 },
          },
          {
            id: "chemical",
            fits: EV,
            label: "Sharp chemical smell",
            weights: { ev_battery_fault: 7 },
            danger: "A chemical smell from an EV can mean a battery fault. Get out and move away.",
          },
          NOT_SURE,
        ],
      },
      {
        id: "when",
        fits: ICE,
        text: "When does it happen?",
        options: [
          { id: "startup", label: "On start-up", weights: { burning_oil: 2, condensation: 2 } },
          {
            id: "accelerating",
            label: "When accelerating",
            weights: { rich_fuel: 2, burning_oil: 1, clutch_burn: 1 },
          },
          { id: "all_time", label: "All the time, even warm", weights: { head_gasket: 3 } },
          { id: "hills_traffic", label: "After hills or traffic", weights: { clutch_burn: 3 } },
          NOT_SURE,
        ],
      },
    ],
  },
  {
    id: "wont_start",
    label: "Won't start",
    emoji: "🔑",
    blurb: "Clicks, cranks or does nothing",
    system: "electrical",
    causes: [
      {
        id: "flat_battery",
        fits: ICE,
        name: "Flat or failing battery",
        system: "electrical",
        urgency: "soon",
        cost: "£0–£150",
        explain:
          "The most common reason a car won't start, especially in cold weather or after sitting.",
        check:
          "Dim dash lights or a fast clicking = battery. Try a jump start; batteries over 5 years old often need replacing.",
        prior: 4,
      },
      {
        id: "starter",
        fits: ICE,
        name: "Starter motor fault",
        system: "electrical",
        urgency: "soon",
        cost: "£150–£450",
        explain: "A single loud click with bright dash lights often means the starter motor.",
        check: "If a jump start doesn't help and the lights stay bright, suspect the starter.",
        prior: 1,
      },
      {
        id: "immobiliser",
        name: "Key or immobiliser problem",
        system: "electrical",
        urgency: "soon",
        cost: "£5–£200",
        explain: "If the key battery is dead or the key isn't recognised, the car won't start.",
        check: "Try the spare key, or hold the key fob right against the start button.",
        prior: 1,
      },
      {
        id: "fuel_supply",
        fits: ICE,
        name: "Fuel problem (empty, pump or filter)",
        system: "fuel",
        urgency: "soon",
        cost: "£0–£500",
        explain: "Cranks normally but won't fire? It may not be getting fuel.",
        check:
          "Is there fuel? Listen for a 2-second hum from the back when you turn the ignition on.",
        prior: 1.5,
      },
      {
        id: "glow_plugs",
        fits: DIESEL,
        name: "Glow plugs (diesel, cold starts)",
        system: "engine",
        urgency: "soon",
        cost: "£100–£350",
        explain: "Diesels that struggle to start on cold mornings often have worn glow plugs.",
        check:
          "Wait for the coil light to go out before cranking. Starts fine when warm? That points here.",
        prior: 0.8,
      },
      {
        id: "terminals",
        name: "Loose or corroded battery terminals",
        system: "electrical",
        urgency: "monitor",
        cost: "£0–£50",
        explain: "A poor connection can look exactly like a flat battery.",
        check: "Look for white or green crust on the battery terminals and check they're tight.",
        prior: 1,
      },
      {
        id: "ev_12v_start",
        fits: EV,
        name: "12V battery flat (the small battery, not the main one)",
        system: "electrical",
        urgency: "soon",
        cost: "£100–£250",
        explain:
          "An EV needs its small 12V battery to wake up, even with a full main battery. It's the number one reason EVs won't start, especially after sitting.",
        check:
          "Try a jump start or a 12V booster pack on the 12V battery (or the jump points under the bonnet), then let it sit in Ready for 20 minutes.",
        prior: 3,
      },
      {
        id: "ev_not_ready",
        fits: EV,
        name: "Won't go into Ready (start procedure)",
        system: "electrical",
        urgency: "monitor",
        cost: "£0",
        explain:
          "Most EVs only switch on with your foot firmly on the brake, the key inside, and the charging cable unplugged.",
        check:
          "Unplug the charging cable, press the brake hard, then press start. Try the spare key and check its battery.",
        prior: 1.5,
      },
      {
        id: "ev_traction",
        fits: EV,
        name: "Main battery too low",
        system: "electrical",
        urgency: "monitor",
        cost: "£0",
        explain: "If the main battery is right down, the car won't drive until it's charged.",
        check:
          "Check the charge level on the dash or app, and charge it, even from a 3-pin socket.",
        prior: 1,
      },
      {
        id: "ev_hv",
        fits: EV,
        name: "High-voltage system fault",
        system: "electrical",
        urgency: "stop",
        cost: "£0–£2,000+",
        explain:
          "If the 12V battery is fine and it still won't go into Ready, the car may have found a high-voltage fault.",
        check: "Get it recovered to an EV-trained garage. Don't touch orange cables.",
        prior: 0.8,
      },
    ],
    questions: [
      {
        id: "what",
        text: "What happens when you try to start it?",
        options: [
          {
            id: "nothing",
            label: "Nothing at all, no lights",
            weights: { flat_battery: 6, terminals: 3, ev_12v_start: 6 },
          },
          {
            id: "clicks",
            fits: ICE,
            label: "Clicking",
            weights: { flat_battery: 4, starter: 3, terminals: 1 },
          },
          { id: "slow", fits: ICE, label: "Turns over slowly", weights: { flat_battery: 6 } },
          {
            id: "cranks",
            fits: ICE,
            label: "Turns over normally but won't fire",
            weights: { fuel_supply: 5, glow_plugs: 2, immobiliser: 2 },
          },
          {
            id: "starts_dies",
            fits: ICE,
            label: "Starts then cuts out",
            weights: { immobiliser: 4, fuel_supply: 3 },
          },
          {
            id: "no_ready",
            fits: EV,
            label: "Dash lights on, but it won't go into Ready",
            weights: { ev_not_ready: 4, ev_hv: 3, ev_12v_start: 2 },
          },
          NOT_SURE,
        ],
      },
      {
        id: "conditions",
        text: "Anything else true?",
        options: [
          {
            id: "cold",
            label: "It's cold out",
            weights: { flat_battery: 2, glow_plugs: 3, ev_12v_start: 2 },
          },
          {
            id: "sat",
            label: "Not used for a week or more",
            weights: { flat_battery: 4, ev_12v_start: 4 },
          },
          { id: "low_fuel", fits: ICE, label: "Fuel is very low", weights: { fuel_supply: 5 } },
          { id: "key_warning", label: "Key or immobiliser message", weights: { immobiliser: 7 } },
          {
            id: "plugged",
            fits: EV,
            label: "Charging cable is still plugged in",
            weights: { ev_not_ready: 7 },
          },
          {
            id: "low_charge",
            fits: EV,
            label: "Main battery shows very low or 0%",
            weights: { ev_traction: 7 },
          },
          NOT_SURE,
        ],
      },
      {
        id: "jump",
        text: "Have you tried a jump start?",
        options: [
          {
            id: "jump_worked",
            label: "Yes, and it started",
            weights: { flat_battery: 5, ev_12v_start: 6 },
          },
          {
            id: "jump_failed",
            label: "Yes, but it still won't start",
            weights: {
              starter: 3,
              fuel_supply: 2,
              immobiliser: 2,
              flat_battery: -3,
              ev_hv: 3,
              ev_12v_start: -3,
            },
          },
          { id: "no_jump", label: "Not yet" },
        ],
      },
    ],
  },
  {
    id: "driving",
    label: "Drives strangely",
    emoji: "🛞",
    blurb: "Pulling, shaking, juddering or slow",
    system: "suspension",
    causes: [
      {
        id: "alignment",
        name: "Wheel alignment or uneven tyre pressures",
        system: "tyres_wheels",
        urgency: "soon",
        cost: "£0–£80",
        explain: "A gentle pull to one side is usually tracking or a low tyre.",
        check: "Check all four tyre pressures first. Look for uneven wear on the tyre edges.",
        prior: 2,
      },
      {
        id: "balance",
        name: "Wheels out of balance",
        system: "tyres_wheels",
        urgency: "soon",
        cost: "£20–£60",
        explain:
          "Vibration through the steering wheel at 50–70 mph often means a wheel balance weight has fallen off.",
        check: "Does it come in at a certain speed and fade above it? Classic balance.",
        prior: 2,
      },
      {
        id: "warped_discs",
        name: "Warped brake discs",
        system: "brakes",
        urgency: "soon",
        cost: "£150–£350",
        explain: "Juddering through the pedal or steering when braking from speed.",
        check: "Only when braking? That points to discs.",
        prior: 1.5,
      },
      {
        id: "sticking_caliper",
        name: "Sticking brake caliper",
        system: "brakes",
        urgency: "stop",
        cost: "£100–£300",
        explain:
          "Pulling to one side with one wheel much hotter than the others. The brake is dragging.",
        check:
          "After a drive, carefully hold your hand near each wheel (don't touch). One very hot = sticking.",
        prior: 0.6,
      },
      {
        id: "clutch_judder",
        fits: ICE,
        name: "Clutch or dual-mass flywheel judder",
        system: "gearbox",
        urgency: "soon",
        cost: "£400–£1,200",
        explain: "Shuddering when pulling away in first gear.",
        check:
          "Only when setting off? A rattle at idle that stops when you press the clutch points to the flywheel.",
        prior: 1,
      },
      {
        id: "boost_leak",
        fits: ICE,
        name: "Turbo or boost leak",
        system: "engine",
        urgency: "soon",
        cost: "£80–£1,200",
        explain: "Loss of power, often with a whistle or limp mode on turbo cars.",
        check: "Listen for a hiss or whistle when accelerating. Check for split hoses.",
        prior: 1,
      },
      {
        id: "limp_mode",
        fits: ICE,
        name: "Limp mode (EGR, DPF or sensor)",
        system: "engine",
        urgency: "soon",
        cost: "£60–£900",
        explain: "The engine protects itself by cutting power when it sees a fault.",
        check: "Usually comes with a warning light. Get the codes read.",
        prior: 1,
      },
      {
        id: "worn_tyres",
        name: "Worn, damaged or bulging tyre",
        system: "tyres_wheels",
        urgency: "stop",
        cost: "£50–£200 per tyre",
        explain: "A bulge or a worn-out tyre can cause wobbling and can blow out.",
        check: "Look at each tyre for bulges, cuts and tread below 1.6 mm (the legal minimum).",
        prior: 0.8,
      },
      {
        id: "steering_fault",
        name: "Power steering fault",
        system: "steering",
        urgency: "soon",
        cost: "£100–£700",
        explain:
          "Heavy steering, especially at low speed, means the power assistance isn't working.",
        check: "Is there a steering warning light? On hydraulic systems check the fluid level.",
        prior: 0.6,
      },
      {
        id: "ev_turtle",
        fits: EV,
        name: "Reduced power (turtle mode)",
        system: "electrical",
        urgency: "soon",
        cost: "£0–£1,500",
        explain:
          "EVs limit power when the main battery is very low, very cold or very hot, or after rapid charging back to back. A fault can do it too.",
        check:
          "Check the charge level and any turtle symbol. If it happens when charged and not in extreme weather, get the fault codes read.",
        prior: 1,
      },
    ],
    questions: [
      {
        id: "feel",
        text: "What does it feel like?",
        options: [
          {
            id: "pulls",
            label: "Pulls to one side",
            weights: { alignment: 4, sticking_caliper: 3 },
          },
          {
            id: "vibration",
            label: "Vibration or shaking",
            weights: { balance: 4, warped_discs: 2, worn_tyres: 2 },
          },
          {
            id: "judder_pullaway",
            fits: ICE,
            label: "Judders when pulling away",
            weights: { clutch_judder: 6 },
          },
          { id: "no_power", label: "Down on power", weights: { boost_leak: 4, limp_mode: 4 } },
          { id: "heavy_steering", label: "Steering is heavy", weights: { steering_fault: 6 } },
          NOT_SURE,
        ],
      },
      {
        id: "when",
        text: "When does it happen?",
        options: [
          {
            id: "braking",
            label: "Only when braking",
            weights: { warped_discs: 5, sticking_caliper: 2 },
          },
          {
            id: "certain_speed",
            label: "At a certain speed (e.g. 50–70 mph)",
            weights: { balance: 5 },
          },
          {
            id: "all_time",
            label: "All the time",
            weights: { alignment: 2, worn_tyres: 2, sticking_caliper: 1 },
          },
          {
            id: "accelerating",
            label: "When accelerating",
            weights: { boost_leak: 2, limp_mode: 2, clutch_judder: 1, ev_turtle: 3 },
          },
          NOT_SURE,
        ],
      },
      {
        id: "extra",
        text: "Anything else?",
        options: [
          {
            id: "hot_wheel",
            label: "One wheel smells hot or smokes",
            weights: { sticking_caliper: 7 },
            danger: "A dragging brake can overheat and fail.",
          },
          {
            id: "warning_light",
            label: "A warning light is on",
            weights: { limp_mode: 4, steering_fault: 2, ev_turtle: 3 },
          },
          { id: "whistle", label: "A whistle or hiss", weights: { boost_leak: 5 } },
          {
            id: "tyre_damage",
            label: "A tyre looks damaged or worn",
            weights: { worn_tyres: 7 },
            danger: "A damaged tyre can blow out.",
          },
          { id: "nothing", label: "Nothing else" },
        ],
      },
    ],
  },
  {
    id: "overheating",
    safety: [
      {
        fits: ["petrol", "diesel", "hybrid"],
        urgency: "stop",
        text: "If the temperature gauge is high or a red temperature warning is on, pull over as soon as it's safe and switch off. Never open the coolant cap while it's hot.",
      },
      {
        fits: ["electric"],
        urgency: "soon",
        text: "If a red battery-temperature or EV system warning comes on, pull over when it's safe and switch off.",
      },
    ],
    label: "Overheating",
    emoji: "🌡️",
    blurb: "Temperature high, steam or cold heater",
    system: "cooling",
    causes: [
      {
        id: "low_coolant",
        name: "Low coolant (leak somewhere)",
        system: "cooling",
        urgency: "stop",
        cost: "£10–£450",
        explain: "The most common cause. Running low lets the engine overheat.",
        check: "Once cold, check the coolant tank. If it's low, top up and look for leaks.",
        prior: 3,
      },
      {
        id: "thermostat",
        fits: ICE,
        name: "Thermostat stuck",
        system: "cooling",
        urgency: "soon",
        cost: "£80–£250",
        explain: "A stuck-shut thermostat stops coolant reaching the radiator.",
        check:
          "Temperature climbs fast on every drive? A garage can check whether coolant is reaching the radiator. Don't touch hoses or open the cap while it's hot.",
        prior: 1.5,
      },
      {
        id: "cooling_fan",
        name: "Radiator fan not working",
        system: "cooling",
        urgency: "soon",
        cost: "£100–£350",
        explain: "Fine on the move but overheats in traffic? The fan probably isn't kicking in.",
        check:
          "Don't run it hot to watch for the fan. A garage can test the fan, its fuse, relay and sensor safely.",
        prior: 1.5,
      },
      {
        id: "water_pump",
        name: "Water pump failing",
        system: "cooling",
        urgency: "soon",
        cost: "£200–£600",
        explain: "A leak or whine from the front of the engine with overheating.",
        check: "Look for drips below the pump area; often done with the cambelt.",
        prior: 1,
      },
      {
        id: "head_gasket_oh",
        fits: ICE,
        name: "Head gasket",
        system: "engine",
        urgency: "stop",
        cost: "£600–£1,500",
        explain: "Coolant disappearing with no leak, white smoke or bubbling in the tank.",
        check:
          "Coolant dropping with no leak, or mayonnaise under the oil cap once cold. A garage can test the coolant for exhaust gas.",
        prior: 0.6,
      },
      {
        id: "ev_battery_hot",
        fits: EV,
        name: "Main battery running hot",
        system: "electrical",
        urgency: "soon",
        cost: "£0–£800",
        explain:
          "Rapid charging, fast motorway runs and hot weather heat the battery. Some EVs, like the Nissan Leaf, have no battery cooling, so they slow down charging to protect it.",
        check:
          "Let it cool before rapid charging again, and use slower charging when you can. If the temperature bar is high on a normal drive, get it checked.",
        prior: 2,
      },
    ],
    questions: [
      {
        id: "when",
        text: "When does it get hot?",
        options: [
          { id: "traffic", label: "In traffic or when stopped", weights: { cooling_fan: 5 } },
          {
            id: "quickly",
            label: "Quickly, on any journey",
            weights: { thermostat: 3, low_coolant: 2 },
          },
          {
            id: "long_drives",
            label: "On long drives or hills",
            weights: { low_coolant: 2, water_pump: 2 },
          },
          {
            id: "rapid",
            fits: EV,
            label: "After rapid charging or fast motorway driving",
            weights: { ev_battery_hot: 6 },
          },
          NOT_SURE,
        ],
      },
      {
        id: "coolant",
        text: "What's the coolant level like (check when cold)?",
        options: [
          {
            id: "low",
            label: "Low or empty",
            weights: { low_coolant: 5, water_pump: 1, head_gasket_oh: 1 },
          },
          {
            id: "keeps_dropping",
            fits: ICE,
            label: "Keeps dropping, can't see a leak",
            weights: { head_gasket_oh: 5 },
          },
          { id: "fine", label: "Looks fine", weights: { thermostat: 2, cooling_fan: 2 } },
          NOT_SURE,
        ],
      },
      {
        id: "other",
        text: "Anything else?",
        options: [
          {
            id: "heater_cold",
            fits: ICE,
            label: "Heater blows cold",
            weights: { low_coolant: 3, thermostat: 2 },
          },
          {
            id: "white_smoke",
            fits: ICE,
            label: "White smoke from the exhaust",
            weights: { head_gasket_oh: 5 },
            danger: "White smoke with overheating can mean head gasket failure.",
          },
          {
            id: "steam",
            label: "Steam from the bonnet",
            weights: { low_coolant: 3, water_pump: 2 },
            danger: "Steam means it's overheating now. Pull over and switch off.",
          },
          {
            id: "whine",
            fits: ICE,
            label: "Whine from the front of the engine",
            weights: { water_pump: 4 },
          },
          { id: "nothing", label: "Nothing else" },
        ],
      },
    ],
  },
  {
    id: "electrical",
    label: "Electrics",
    emoji: "⚡",
    blurb: "Battery, lights, windows or screen",
    system: "electrical",
    causes: [
      {
        id: "parasitic",
        name: "Something draining the battery overnight",
        system: "electrical",
        urgency: "soon",
        cost: "£50–£250",
        explain: "If the battery's flat every morning, something is staying on.",
        check: "Check boot and glovebox lights, and any dashcam or tracker wired in permanently.",
        prior: 1.5,
      },
      {
        id: "old_battery",
        name: "Old battery",
        system: "electrical",
        urgency: "soon",
        cost: "£80–£200",
        explain: "Batteries last about 4–6 years and get worse in the cold.",
        check: "Many garages and parts shops test batteries for free.",
        prior: 2,
      },
      {
        id: "alternator",
        fits: ICE,
        name: "Alternator not charging",
        system: "electrical",
        urgency: "stop",
        cost: "£150–£450",
        explain:
          "Lights dimming and electrics acting up while driving, often with the battery light on. The car can cut out once the battery runs down.",
        check:
          "Pull over as soon as it's safe, switch off and call breakdown cover. They can test the charging system at the roadside.",
        prior: 1,
      },
      {
        id: "fuse",
        name: "Blown fuse",
        system: "electrical",
        urgency: "monitor",
        cost: "£1–£80",
        explain: "One thing stops working completely (a socket, the radio, wipers).",
        check: "Check the fuse box diagram in your handbook and look for a broken fuse.",
        prior: 2,
      },
      {
        id: "window_reg",
        name: "Window motor or regulator",
        system: "bodywork",
        urgency: "monitor",
        cost: "£80–£250",
        explain: "A window that's slow, noisy, drops or won't move.",
        check: "Listen for the motor whirring when you press the switch.",
        prior: 1,
      },
      {
        id: "bulb",
        name: "Blown bulb",
        system: "electrical",
        urgency: "soon",
        cost: "£5–£80",
        explain: "One light out is usually just the bulb. It's an MOT fail and you can be fined.",
        check: "Walk round the car with the lights and indicators on.",
        prior: 2,
      },
      {
        id: "software",
        name: "Infotainment software glitch",
        system: "software",
        urgency: "monitor",
        cost: "£0–£150",
        explain: "Screens freezing, Bluetooth or CarPlay dropping out.",
        check:
          "Hold the power or volume button for 10–20 seconds to reboot it. Check for software updates.",
        prior: 1.5,
      },
      {
        id: "dc_dc",
        fits: EV,
        name: "12V not being charged (DC-DC converter)",
        system: "electrical",
        urgency: "soon",
        cost: "£150–£1,200",
        explain:
          "In an EV the DC-DC converter keeps the 12V battery topped up from the main battery. If it fails, the 12V keeps going flat.",
        check:
          "Get the 12V battery tested. If a new one goes flat again quickly, ask the garage to check the DC-DC converter.",
        prior: 1,
      },
      {
        id: "ev_charging",
        fits: EV,
        name: "Charging problem (cable, charge point or charge port)",
        system: "electrical",
        urgency: "soon",
        cost: "£0–£800",
        explain:
          "A lot of charging failures are the charge point, its cable or the connection, not the car.",
        check:
          "Try another charger, ideally a different make of charge point, and a different cable. Look for damage or dirt in the charge port. If it works elsewhere, report the faulty charger.",
        prior: 1.5,
      },
      {
        id: "charge_settings",
        fits: EV,
        name: "Charge timer, charge limit or app setting",
        system: "software",
        urgency: "monitor",
        cost: "£0",
        explain:
          "A scheduled charge time, a charge limit already reached or an off-peak setting can stop AC charging from starting.",
        check:
          "Check the charging settings in the car and its app (and your home charger's app), then try 'charge now'.",
        prior: 0.8,
      },
      {
        id: "onboard_charger",
        fits: EV,
        name: "On-board charger or AC side of the charge port",
        system: "electrical",
        urgency: "soon",
        cost: "Ask for a quote",
        explain:
          "AC charging goes through the car's own on-board charger; rapid DC bypasses it. Failing on every AC charger but working on rapid DC points here.",
        check:
          "Confirm it fails on more than one AC charger and cable but works on rapid DC, then book an EV-trained garage to read the charging codes.",
        prior: 0.5,
      },
      {
        id: "dc_side",
        fits: EV,
        name: "Rapid-charge (DC) side: connection, inlet or the car's DC parts",
        system: "electrical",
        urgency: "soon",
        cost: "Ask for a quote",
        explain:
          "Rapid chargers talk to the car before they start. A dirty or damaged inlet, a handshake problem or a fault in the car's DC charging parts can stop rapid charging while AC still works.",
        check:
          "Try a rapid charger from a different network. If it fails on all of them but AC is fine, get an EV-trained garage to read the codes.",
        prior: 0.5,
      },
      {
        id: "inlet_lock",
        fits: EV,
        name: "Charge port lock or flap",
        system: "electrical",
        urgency: "soon",
        cost: "£0–£400",
        explain:
          "The car locks the plug in before charging. If the lock or flap motor sticks, charging won't start or the cable won't release.",
        check:
          "Lock and unlock the car, then try again. The handbook shows the emergency cable release. A weak 12V battery can also stop the lock working.",
        prior: 0.6,
      },
      {
        id: "ev_12v_charge",
        fits: EV,
        name: "Weak 12V battery",
        system: "electrical",
        urgency: "soon",
        cost: "£80–£250",
        explain:
          "EVs still use a small 12V battery to wake up, unlock the charge port and start charging. When it's weak you can get odd messages and charging can fail.",
        check:
          "Get the 12V battery tested (many garages and parts shops do it free). This is the small battery, not the main one.",
        prior: 0.6,
      },
      {
        id: "battery_temp",
        fits: EV,
        name: "Main battery too cold or hot",
        system: "electrical",
        urgency: "monitor",
        cost: "£0",
        explain:
          "Charging slows down or pauses to protect the main battery when it's very cold or hot, especially on rapid chargers.",
        check:
          "Precondition the battery before rapid charging if your car offers it, or try again after a drive. If it keeps happening in mild weather, get it checked.",
        prior: 0.6,
      },
    ],
    questions: [
      {
        id: "what",
        text: "What's going wrong?",
        options: [
          {
            id: "flat_mornings",
            label: "Battery's flat in the mornings",
            weights: { parasitic: 4, old_battery: 4, dc_dc: 2 },
          },
          {
            id: "dimming",
            label: "Lights dim or flicker while driving",
            weights: { alternator: 6, dc_dc: 6 },
            danger:
              "Dimming lights while driving can mean the battery isn't being charged and the car may cut out. Pull over when it's safe, switch off and call breakdown cover.",
          },
          {
            id: "one_thing_dead",
            label: "One thing has stopped working",
            weights: { fuse: 5, bulb: 2 },
          },
          { id: "window", label: "A window or lock", weights: { window_reg: 6, fuse: 1 } },
          { id: "light_out", label: "A light is out", weights: { bulb: 7 } },
          { id: "screen", label: "Screen, Bluetooth or CarPlay", weights: { software: 7 } },
          {
            id: "wont_charge",
            fits: EV,
            label: "It won't charge",
            weights: {
              ev_charging: 2,
              onboard_charger: 1,
              dc_side: 1,
              inlet_lock: 1,
              ev_12v_charge: 1,
              battery_temp: 1,
              charge_settings: 1,
            },
            excludes: [
              "parasitic",
              "old_battery",
              "alternator",
              "fuse",
              "window_reg",
              "bulb",
              "software",
              "dc_dc",
            ],
          },
          NOT_SURE,
        ],
      },
      {
        id: "where_fails",
        fits: EV,
        askIf: { what: ["wont_charge"] },
        text: "Where won't it charge?",
        options: [
          {
            id: "ac",
            label: "Home or normal charger (AC)",
            weights: { onboard_charger: 4, charge_settings: 3, ev_charging: 2 },
            excludes: ["dc_side"],
          },
          {
            id: "dc",
            label: "Rapid charger (DC)",
            weights: { dc_side: 4, battery_temp: 3, ev_charging: 2 },
            excludes: ["onboard_charger", "charge_settings"],
          },
          {
            id: "both",
            label: "Both AC and rapid DC",
            weights: { inlet_lock: 3, ev_12v_charge: 3 },
          },
          NOT_SURE,
        ],
      },
      {
        id: "ac_settings",
        fits: EV,
        askIf: { what: ["wont_charge"], where_fails: ["ac"] },
        text: "Have you checked for a charge timer or charge limit?",
        help: "In the car's charging menu, its app and your home charger's app. Off-peak tariffs often set one.",
        options: [
          { id: "found", label: "Yes, one was set", weights: { charge_settings: 9 } },
          { id: "none", label: "Checked, none set", excludes: ["charge_settings"] },
          NOT_SURE,
        ],
      },
      {
        id: "dc_conditions",
        fits: EV,
        askIf: { what: ["wont_charge"], where_fails: ["dc"] },
        text: "Was the battery cold, or nearly full?",
        help: "Rapid charging slows right down when the battery is cold or above about 80%.",
        options: [
          {
            id: "cold_full",
            label: "Yes, a cold day, no preconditioning, or above 80%",
            weights: { battery_temp: 7 },
          },
          { id: "warm", label: "No, warm battery and low charge", weights: { dc_side: 3 } },
          NOT_SURE,
        ],
      },
      {
        id: "starts",
        fits: EV,
        askIf: { what: ["wont_charge"] },
        text: "Does it start charging at all?",
        options: [
          {
            id: "never",
            label: "Never starts",
            weights: { charge_settings: 2, inlet_lock: 2, ev_12v_charge: 2, ev_charging: 1 },
          },
          {
            id: "stops",
            label: "Starts, then stops",
            weights: { ev_charging: 3, battery_temp: 2, onboard_charger: 2, dc_side: 2 },
          },
          {
            id: "slow",
            label: "Charges, but much slower than usual",
            weights: { battery_temp: 5, ev_charging: 2 },
          },
          NOT_SURE,
        ],
      },
      {
        id: "other_chargers",
        fits: EV,
        askIf: { what: ["wont_charge"] },
        text: "Have you tried more than one charger?",
        help: "The quickest way to tell a charger problem from a car problem.",
        options: [
          {
            id: "works_elsewhere",
            label: "Yes, it works on another one",
            weights: { ev_charging: 8 },
          },
          {
            id: "fails_everywhere",
            label: "Yes, it fails on every one",
            weights: {
              onboard_charger: 3,
              dc_side: 3,
              inlet_lock: 2,
              ev_12v_charge: 2,
              battery_temp: 1,
            },
            excludes: ["ev_charging"],
          },
          { id: "only_one", label: "Only tried one", weights: { ev_charging: 2 } },
          NOT_SURE,
        ],
      },
      {
        id: "message",
        fits: EV,
        askIf: { what: ["wont_charge"] },
        text: "What does the car or charger say?",
        help: "You can also type the exact message in the box at the top.",
        options: [
          {
            id: "flap",
            label: "Charge flap or cable won't open, lock or release",
            weights: { inlet_lock: 6, ev_12v_charge: 3 },
          },
          {
            id: "temp_msg",
            label: "Battery too cold or hot, or charging limited",
            weights: { battery_temp: 7 },
          },
          {
            id: "error_msg",
            label: "A charging error or system fault message",
            weights: { ev_charging: 2, onboard_charger: 2, dc_side: 2, ev_12v_charge: 2 },
          },
          {
            id: "lots_msgs",
            label: "Lots of warnings, or the car is slow to wake up",
            weights: { ev_12v_charge: 6 },
          },
          { id: "no_msg", label: "No message", weights: { charge_settings: 2, ev_charging: 1 } },
          NOT_SURE,
        ],
      },
      {
        id: "age",
        askIf: { what: ["flat_mornings", "dimming", "not_sure"] },
        text: "How old is the 12V battery?",
        help: "The normal car battery. On an electric car it's the small one, not the main battery.",
        options: [
          {
            id: "new",
            label: "Under 3 years",
            weights: { parasitic: 2, alternator: 1, old_battery: -2 },
          },
          { id: "old", label: "4 years or more", weights: { old_battery: 4 } },
          NOT_SURE,
        ],
      },
    ],
  },
  {
    id: "gearbox",
    fits: ICE,
    label: "Gears & clutch",
    emoji: "⚙️",
    blurb: "Slipping, grinding or jerky changes",
    system: "gearbox",
    causes: [
      {
        id: "worn_clutch",
        gearbox: ["manual"],
        name: "Worn clutch",
        system: "gearbox",
        urgency: "soon",
        cost: "£400–£900",
        explain: "Revs rise but the car doesn't speed up, especially in high gears or uphill.",
        check:
          "In 4th at low speed, floor it. If the revs flare without pulling, the clutch is slipping.",
        prior: 2,
      },
      {
        id: "clutch_hydraulics",
        gearbox: ["manual"],
        name: "Clutch hydraulics (master or slave cylinder)",
        system: "gearbox",
        urgency: "soon",
        cost: "£100–£350",
        explain: "A spongy, sticking or floor-dropping clutch pedal.",
        check: "Check the brake/clutch fluid reservoir and look for leaks around the pedal.",
        prior: 1,
      },
      {
        id: "synchro",
        gearbox: ["manual"],
        name: "Worn gearbox synchros",
        system: "gearbox",
        urgency: "soon",
        cost: "£300–£1,200",
        explain: "Grinding going into a particular gear, often 2nd or 3rd.",
        check: "Does it grind even with the clutch fully down and a slow change?",
        prior: 1,
      },
      {
        id: "auto_fluid",
        gearbox: ["auto"],
        name: "Automatic gearbox fluid, solenoid or valve body",
        system: "gearbox",
        urgency: "soon",
        cost: "£150–£800",
        explain: "Delayed, harsh or jerky changes in an automatic.",
        check:
          "Has the gearbox oil ever been changed? Many 'sealed for life' boxes benefit from it.",
        prior: 1.5,
      },
      {
        id: "dsg",
        name: "DSG / dual-clutch unit (mechatronics or clutch pack)",
        system: "gearbox",
        urgency: "soon",
        cost: "£400–£1,800",
        explain: "Juddering at low speed or a gearbox warning on dual-clutch boxes.",
        check: "Common on DSG/PowerShift/EDC. Get a specialist to read the codes.",
        prior: 0.8,
        gearbox: ["dsg"],
      },
      {
        id: "firm_shift",
        name: "A firm change under hard acceleration (often normal)",
        system: "gearbox",
        urgency: "monitor",
        cost: "£0",
        explain:
          "Many automatics change gear harder at full throttle on purpose. If normal driving is smooth with no warning light, it may not be a fault.",
        check:
          "Note whether it only happens flat out, and whether it gets worse. If it starts in normal driving, get the gearbox codes read.",
        prior: 0.3,
        gearbox: ["auto", "dsg"],
      },
      {
        id: "adaptation",
        name: "Gearbox needs to relearn (adaptations)",
        system: "gearbox",
        urgency: "monitor",
        cost: "£0–£150",
        explain:
          "After a battery disconnect, software update or gearbox work, automatics can change harshly until they relearn, or until a garage resets the adaptations.",
        check:
          "Did it start straight after work on the car? Ask that garage to check and reset the gearbox adaptations.",
        prior: 0.3,
        gearbox: ["auto", "dsg"],
      },
      {
        id: "load_misfire",
        name: "Engine misfire under load (can feel like a gearbox jolt)",
        system: "engine",
        urgency: "soon",
        cost: "£80–£600",
        explain: "A misfire when accelerating hard can feel like a jolt or a harsh gear change.",
        check:
          "Is the engine light on or flashing? Get the engine codes read as well as the gearbox.",
        prior: 0.3,
      },
    ],
    questions: [
      {
        id: "type",
        text: "What kind of gearbox?",
        options: [
          {
            id: "manual",
            label: "Manual",
            weights: { worn_clutch: 2, clutch_hydraulics: 1, synchro: 1 },
            excludes: ["auto_fluid", "dsg", "firm_shift", "adaptation"],
          },
          {
            id: "auto",
            label: "Automatic with a torque converter or CVT (e.g. ZF 8-speed, Aisin)",
            weights: { auto_fluid: 3 },
            excludes: ["dsg", "worn_clutch", "clutch_hydraulics", "synchro"],
          },
          {
            id: "dsg",
            label: "Dual-clutch (DSG, S tronic, PowerShift, EDC)",
            weights: { dsg: 4 },
            excludes: ["auto_fluid", "worn_clutch", "clutch_hydraulics", "synchro"],
          },
          {
            id: "auto_unsure",
            label: "Automatic, not sure which type",
            weights: { auto_fluid: 1, dsg: 1 },
            excludes: ["worn_clutch", "clutch_hydraulics", "synchro"],
          },
          NOT_SURE,
        ],
      },
      {
        id: "symptom",
        text: "What's it doing?",
        options: [
          {
            id: "slipping",
            label: "Revs rise but no extra speed",
            weights: { worn_clutch: 6, auto_fluid: 2 },
          },
          {
            id: "grinding",
            label: "Grinding into gear",
            weights: { synchro: 5, clutch_hydraulics: 2 },
          },
          {
            id: "pedal",
            label: "Clutch pedal spongy, sticking or on the floor",
            weights: { clutch_hydraulics: 7 },
          },
          {
            id: "jerky",
            label: "Jerky, delayed or harsh changes",
            weights: { auto_fluid: 2, dsg: 2, adaptation: 1, firm_shift: 1, load_misfire: 1 },
          },
          { id: "judder", label: "Judders at low speed", weights: { dsg: 4, worn_clutch: 2 } },
          NOT_SURE,
        ],
      },
      {
        id: "when_jerky",
        askIf: { symptom: ["jerky"], type: ["auto", "dsg", "auto_unsure", "not_sure"] },
        text: "When does it happen?",
        options: [
          {
            id: "hard_only",
            label: "Only when I accelerate hard",
            weights: { firm_shift: 5, load_misfire: 2 },
          },
          {
            id: "normal_too",
            label: "In normal, gentle driving too",
            weights: { auto_fluid: 3, dsg: 3, adaptation: 1 },
            excludes: ["firm_shift"],
          },
          NOT_SURE,
        ],
      },
      {
        id: "flare",
        askIf: { symptom: ["jerky"], type: ["auto", "dsg", "auto_unsure", "not_sure"] },
        text: "Do the revs flare up without the car speeding up?",
        options: [
          {
            id: "yes",
            label: "Yes, the revs jump between gears",
            weights: { auto_fluid: 5, dsg: 5 },
            excludes: ["firm_shift"],
          },
          { id: "no", label: "No", weights: { firm_shift: 2, adaptation: 1 } },
          NOT_SURE,
        ],
      },
      {
        id: "context",
        askIf: { symptom: ["jerky"], type: ["auto", "dsg", "auto_unsure", "not_sure"] },
        text: "Any warning, or did it start after work on the car?",
        options: [
          {
            id: "warning",
            label: "A warning light or gearbox message",
            weights: { auto_fluid: 4, dsg: 4, load_misfire: 2 },
            excludes: ["firm_shift"],
          },
          {
            id: "recent_work",
            label: "Started after a battery change, software update or other work",
            weights: { adaptation: 7 },
          },
          { id: "neither", label: "Neither", weights: { firm_shift: 2 } },
          NOT_SURE,
        ],
      },
    ],
  },
  {
    id: "brakes",
    label: "Brakes",
    emoji: "🛑",
    blurb: "Soft pedal, pulling, noise or judder",
    system: "brakes",
    causes: [
      {
        id: "air_leak_fluid",
        name: "Air or leak in the brake system",
        system: "brakes",
        urgency: "stop",
        cost: "£60–£300",
        explain: "A soft or sinking pedal means the brakes may not stop you.",
        check:
          "Check the brake fluid level. Don't drive if the pedal feels spongy or goes to the floor.",
        prior: 1,
      },
      {
        id: "pads_worn",
        name: "Worn pads or discs",
        system: "brakes",
        urgency: "soon",
        cost: "£90–£300 per axle",
        explain: "Squealing or grinding when braking.",
        check: "Look through the wheel at the pads; a lip on the disc edge means it's worn.",
        prior: 3,
      },
      {
        id: "caliper",
        name: "Sticking caliper",
        system: "brakes",
        urgency: "stop",
        cost: "£100–£300",
        explain: "Pulling to one side when braking, or one wheel very hot.",
        check: "After a drive, hold your hand near each wheel (don't touch) to compare heat.",
        prior: 1,
      },
      {
        id: "discs_warped",
        name: "Warped discs",
        system: "brakes",
        urgency: "soon",
        cost: "£150–£350",
        explain: "Pulsing pedal or steering wobble when braking from speed.",
        check: "Only when braking from higher speeds? That points to discs.",
        prior: 1.5,
      },
      {
        id: "handbrake",
        name: "Handbrake needs adjusting or EPB fault",
        system: "brakes",
        urgency: "soon",
        cost: "£40–£300",
        explain: "A weak handbrake or electronic parking brake warning. It's an MOT fail.",
        check: "Does the car roll on a slope with the handbrake on?",
        prior: 1,
      },
      {
        id: "rusty_discs",
        fits: EV,
        name: "Rusty brake discs (EVs brake less)",
        system: "brakes",
        urgency: "soon",
        cost: "£150–£400",
        explain:
          "Electric cars slow down using the motor, so the brakes are used less and the discs can rust and pit, especially if parked a lot.",
        check:
          "Look at the discs through the wheel: an orange crust or a rough lip suggests rust. A few firm stops from 40 mph can clean light rust.",
        prior: 1.5,
      },
    ],
    questions: [
      {
        id: "symptom",
        text: "What's happening?",
        options: [
          {
            id: "soft_pedal",
            label: "Pedal is soft, spongy or sinks",
            weights: { air_leak_fluid: 8 },
            danger: "A soft brake pedal can mean the brakes could fail.",
          },
          { id: "noise", label: "Squeal or grind", weights: { pads_worn: 6 } },
          {
            id: "pulls",
            label: "Pulls to one side when braking",
            weights: { caliper: 5, pads_worn: 1 },
          },
          { id: "judder", label: "Judder or pulsing", weights: { discs_warped: 6 } },
          { id: "handbrake", label: "Handbrake is weak", weights: { handbrake: 7 } },
          {
            id: "grind_parked",
            fits: EV,
            label: "Grinding or scraping, worse after it's been parked",
            weights: { rusty_discs: 6, pads_worn: 1 },
          },
          NOT_SURE,
        ],
      },
      {
        id: "extra",
        text: "Anything else?",
        options: [
          {
            id: "hot_smell",
            label: "Hot or burning smell from a wheel",
            weights: { caliper: 5 },
            danger: "A dragging brake can overheat.",
          },
          {
            id: "fluid_low",
            label: "Brake fluid is low",
            weights: { air_leak_fluid: 4, pads_worn: 1 },
          },
          {
            id: "warning",
            label: "Brake warning light",
            weights: { pads_worn: 2, air_leak_fluid: 2 },
          },
          { id: "nothing", label: "Nothing else" },
        ],
      },
    ],
  },
];

export type Answer = { questionId: string; optionId: string };

export type RankedCause = Cause & {
  /** Internal rule score share. Never shown as a probability. */
  likelihood: number;
  /** The answers that point to this cause. */
  why: string[];
};

export type DiagnosisResult = {
  area: Area;
  causes: RankedCause[];
  /** 0–100: how clearly the top cause stands out. */
  confidence: number;
  dangers: string[];
  answeredText: { question: string; answer: string }[];
  /** What to do now: the most urgent of the safety rules and the likely causes. */
  urgency: Urgency | null;
  /** Answers were too vague to pick anything; ask for one more clue. */
  needClue: boolean;
  /** The top causes scored the same, so none is "most likely". */
  tied: boolean;
};

const URGENCY_RANK: Record<Urgency, number> = { monitor: 0, soon: 1, stop: 2 };

/** The more urgent of two (null counts as nothing). */
export function worse(a: Urgency | null, b: Urgency | null): Urgency | null {
  if (!a) return b;
  if (!b) return a;
  return URGENCY_RANK[a] >= URGENCY_RANK[b] ? a : b;
}

/**
 * Whether something tagged `fits` applies. With the powertrain unknown we
 * assume a petrol or diesel car (most are), so EV-only items stay out.
 */
function applies(fits: Powertrain[] | undefined, powertrain: Powertrain | null): boolean {
  if (!fits) return true;
  return powertrain ? fits.includes(powertrain) : fits.some((f) => f !== "electric");
}

/** An area with only the causes, questions and answers that fit the car. */
export function areaFor(
  area: Area,
  powertrain: Powertrain | null,
  gearbox: Gearbox | null = null,
): Area {
  return {
    ...area,
    ...(area.safety ? { safety: area.safety.filter((x) => applies(x.fits, powertrain)) } : {}),
    causes: area.causes
      .filter((c) => applies(c.fits, powertrain))
      .filter((c) => !gearbox || !c.gearbox || c.gearbox.includes(gearbox))
      .map((c) => (powertrain && c.byPower?.[powertrain] ? { ...c, ...c.byPower[powertrain] } : c)),
    questions: area.questions
      .filter((q) => applies(q.fits, powertrain))
      .map((q) => ({ ...q, options: q.options.filter((o) => applies(o.fits, powertrain)) }))
      .filter((q) => q.options.some((o) => o !== NOT_SURE)),
  };
}

/** The problem areas that apply to this kind of car. */
export function areasFor(powertrain: Powertrain | null, gearbox: Gearbox | null = null): Area[] {
  return AREAS.filter((a) => applies(a.fits, powertrain)).map((a) =>
    areaFor(a, powertrain, gearbox),
  );
}

export function findArea(
  id: string | null | undefined,
  powertrain: Powertrain | null = null,
  gearbox: Gearbox | null = null,
): Area | null {
  const area = AREAS.find((a) => a.id === id);
  return area && applies(area.fits, powertrain) ? areaFor(area, powertrain, gearbox) : null;
}

/** The gearbox type answer a confirmed gearbox gives, so it isn't asked again. */
export function gearboxAnswer(area: Area, gearbox: Gearbox | null): Answer[] {
  if (!gearbox || !area.questions.some((q) => q.id === "type")) return [];
  return [{ questionId: "type", optionId: gearbox }];
}

/** Maps a garage transmission (manual, automatic, cvt, dct). "automatic" alone isn't enough. */
export function gearboxFromTransmission(t: string | null | undefined): Gearbox | null {
  if (t === "manual") return "manual";
  if (t === "dct") return "dsg";
  if (t === "cvt") return "auto";
  return null;
}

export const POWERTRAIN_LABEL: Record<Powertrain, string> = {
  petrol: "Petrol",
  diesel: "Diesel",
  hybrid: "Hybrid",
  electric: "Electric",
};

/** Maps a garage fuel type (petrol, diesel, electric, hybrid, lpg, other). */
export function powertrainFromFuel(fuel: string | null | undefined): Powertrain | null {
  const f = (fuel ?? "").toLowerCase();
  if (f.includes("electric") || f === "ev") return "electric";
  if (f.includes("hybrid")) return "hybrid";
  if (f.includes("diesel")) return "diesel";
  if (f.includes("petrol") || f === "lpg") return "petrol";
  return null;
}

const DIESEL_WORDS =
  /\b(diesel|\d{3}d|\d\.\dd|x?drive\d{2}d|[a-z]?\d{2,3}\s?d|s?d4|td[4-6]|tdv[68]|sdv[68]|tdi|tdci|cdi|crdi|cdti|dci|hdi|bluehdi|d-?4d|jtd|jtdm|multijet|ddis|i-?dtec|skyactiv-d|d[2-5])\b/i;
const PETROL_WORDS =
  /\b(petrol|\d{3}i|x?drive\d{2}i|tsi|tfsi|fsi|gti|ecoboost|vtec|i-?vtec|t-?gdi|gdi|puretech|tce|skyactiv-g|t[2-6])\b/i;

/** Petrol or diesel from engine or trim wording like "420d", "2.0 TDI" or "1.0 EcoBoost". */
export function powertrainFromText(text: string | null | undefined): Powertrain | null {
  const t = (text ?? "").trim();
  if (!t) return null;
  if (DIESEL_WORDS.test(t)) return "diesel";
  if (PETROL_WORDS.test(t)) return "petrol";
  return null;
}

/** The questions still to ask, given the answers so far (respects skips). */
export function questionsFor(area: Area, answers: Answer[]): Question[] {
  const skipped = new Set<string>();
  for (const a of answers) {
    const q = area.questions.find((x) => x.id === a.questionId);
    q?.options.find((o) => o.id === a.optionId)?.skip?.forEach((id) => skipped.add(id));
  }
  const picked = new Map(answers.map((a) => [a.questionId, a.optionId]));
  return area.questions.filter(
    (q) =>
      !skipped.has(q.id) &&
      Object.entries(q.askIf ?? {}).every(([qid, ids]) => ids.includes(picked.get(qid) ?? "")),
  );
}

/** Scores every cause from the answers and returns the most likely few. */
export function diagnose(area: Area, answers: Answer[]): DiagnosisResult {
  // Only answers to questions that are still asked count.
  const asked = new Set(questionsFor(area, answers).map((q) => q.id));
  const picks = answers
    .filter((a) => asked.has(a.questionId))
    .map((a) => {
      const q = area.questions.find((x) => x.id === a.questionId);
      return { q, opt: q?.options.find((o) => o.id === a.optionId) };
    })
    .filter((p): p is { q: Question; opt: Option } => !!p.q && !!p.opt);

  // 1. Safety rules first. Nothing later (ranking or AI) can remove them.
  const onlyPick = picks.find((p) => p.opt.only);
  const dangers: string[] = [];
  let urgency: Urgency | null = null;
  for (const x of area.safety ?? []) {
    dangers.push(x.text);
    urgency = worse(urgency, x.urgency);
  }
  if (!onlyPick) {
    for (const p of picks) if (p.opt.danger) dangers.push(p.opt.danger);
    if (picks.some((p) => p.opt.danger)) urgency = "stop";
  }
  const noiseSound = area.id === "noise" ? picks.find((p) => p.q.id === "sound")?.opt.id : null;
  const noiseWhen = area.id === "noise" ? picks.find((p) => p.q.id === "when")?.opt.id : null;
  const noiseWhere = area.id === "noise" ? picks.find((p) => p.q.id === "where")?.opt.id : null;
  const engineKnockPossible =
    noiseSound === "knock" &&
    area.causes.some((c) => c.id === "engine_knock") &&
    (noiseWhere === "engine_bay" ||
      (["cold_start", "startup", "idle", "revving"].includes(noiseWhen ?? "") &&
        noiseWhere !== "wheel"));
  if (engineKnockPossible) {
    dangers.push(
      "A new engine knock can be serious. Stop safely and switch off; arrange an inspection before driving or restarting.",
    );
    urgency = "stop";
  }

  // 2. Rule out what the answers make impossible.
  const out = new Set(picks.flatMap((p) => p.opt.excludes ?? []));
  const keeps: Set<string>[] = [];
  for (const { q, opt } of picks) {
    if (opt.only) keeps.push(new Set(opt.only));
    else if (q.narrows && opt.weights && Object.keys(opt.weights).length)
      keeps.push(new Set([...Object.keys(opt.weights), ...(opt.also ?? []), "info_light"]));
  }
  // A generic location or timing alone cannot establish a belt, timing chain or engine knock.
  const soundSpecific: Record<string, string[]> = {
    aux_belt: ["squeal"],
    timing_chain: ["rattle"],
    engine_knock: ["knock"],
    start_clunk: ["clunk"],
    low_oil_tick: ["tick", "rattle"],
    turbo_noise: ["whistle", "whine"],
  };
  const allowed = (id: string) =>
    !out.has(id) &&
    keeps.every((k) => k.has(id)) &&
    (area.id !== "noise" || !soundSpecific[id] || soundSpecific[id]!.includes(noiseSound ?? "")) &&
    !(id === "engine_knock" && noiseWhere === "wheel") &&
    !(
      engineKnockPossible &&
      ["suspension", "cv_joint", "wheel_bearing", "brake_pads", "gearbox_whine"].includes(id)
    );

  // 3. Score what's left.
  const scores = new Map(area.causes.map((c) => [c.id, c.prior ?? 1]));
  const why = new Map<string, string[]>();
  const answeredText: { question: string; answer: string }[] = [];
  let informative = 0;
  for (const { q, opt } of picks) {
    answeredText.push({ question: q.text, answer: opt.label });
    if (opt.weights && Object.keys(opt.weights).length) informative++;
    for (const [id, w] of Object.entries(opt.weights ?? {})) {
      if (!scores.has(id)) continue;
      scores.set(id, scores.get(id)! + w);
      if (w > 0) why.set(id, [...(why.get(id) ?? []), opt.label]);
    }
  }
  const ranked = area.causes
    .filter((c) => allowed(c.id))
    .map((c) => ({ cause: c, score: Math.max(0, scores.get(c.id)!) }))
    .sort((x, y) => y.score - x.score);
  const total = ranked.reduce((sum, r) => sum + r.score, 0) || 1;

  // Not enough to go on: all "Not sure", or the key question unanswered with little else.
  const keyUnsure = picks.some((p) => p.q.key && p.opt.id === NOT_SURE.id);
  // With the key question unknown, one strong clue (e.g. "lots of lights at once") is enough.
  const strongClue = picks.some(
    (p) => !p.q.key && Math.max(0, ...Object.values(p.opt.weights ?? {})) >= 3,
  );
  const needClue =
    !onlyPick &&
    (informative === 0 ||
      (keyUnsure && !strongClue) ||
      (area.id === "noise" &&
        (!noiseSound ||
          noiseSound === NOT_SURE.id ||
          !noiseWhen ||
          noiseWhen === NOT_SURE.id ||
          !ranked.some((r) => r.score > 0 && why.has(r.cause.id)))));

  const top = needClue ? [] : ranked.slice(0, 3).filter((r) => r.score > 0 && why.has(r.cause.id));
  const causes = top.map((r) => ({
    ...r.cause,
    likelihood: Math.round((r.score / total) * 100),
    why: why.get(r.cause.id) ?? [],
  }));
  const tied = top.length > 1 && top[0]!.score === top[1]!.score;
  const share = causes[0]?.likelihood ?? 0;
  const confidence = tied ? 0 : Math.round(share * Math.min(1, 0.5 + informative * 0.25));
  urgency = worse(urgency, causes[0]?.urgency ?? null);
  // Equal evidence must not hide a dangerous alternative merely because it was listed second.
  if (tied)
    for (const r of top.filter((r) => r.score === top[0]!.score))
      urgency = worse(urgency, r.cause.urgency);
  return { area, causes, confidence, dangers, answeredText, urgency, needClue, tied };
}

/** Text for a community help post, written from the diagnosis so far. */
export function helpPostText(
  result: DiagnosisResult,
  car: string | null,
  description: string,
): string {
  // "Not sure" answers don't tell owners anything, so they're left out.
  const facts = result.answeredText.filter((a) => a.answer !== NOT_SURE.label);
  const lines = [
    `${result.area.label}${car ? ` on my ${car}` : ""}. Has anyone had this?`,
    "",
    ...facts.map((a) => `• ${a.question} ${a.answer}`),
  ];
  if (description.trim()) lines.push("", description.trim());
  if (result.causes[0]) {
    lines.push(
      "",
      `RevMate thinks it could be ${result.causes
        .slice(0, 2)
        .map((c) => c.name.toLowerCase())
        .join(" or ")}. How did you fix yours?`,
    );
  }
  return lines.join("\n");
}
