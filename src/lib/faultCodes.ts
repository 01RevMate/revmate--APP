// Fault code lookup for Fix a problem. No AI and nothing sent anywhere:
// standard (SAE J2012 generic) OBD-II meanings for the codes UK owners see
// most, plus what each range of codes is about, so any code gets a sensible
// answer. Maker-specific codes (P1xxx, BMW hex codes like 600C) are named as
// such rather than guessed.

import type { Powertrain, Urgency } from "@/lib/diagnosis";

export type CodeInfo = {
  code: string;
  /** Plain-English meaning. */
  meaning: string;
  /** What usually causes it, most common first. */
  causes: string[];
  urgency: Urgency;
  /** ISSUE_SYSTEMS id. */
  system: string;
  /** Where to carry on in Fix a problem. */
  start?: { area: string; answers: Record<string, string> };
  /** True when we only know the code's group, not the exact meaning. */
  general?: boolean;
  /** True for maker-specific codes. */
  maker?: boolean;
};

type Entry = Omit<CodeInfo, "code">;

const ENGINE_LIGHT = { area: "warning_light", answers: { which: "engine" } };
const ENGINE_FLASH = {
  area: "warning_light",
  answers: { which: "engine", flashing: "flashing" },
};

const misfire = (cyl: string): Entry => ({
  meaning: cyl ? `Misfire on cylinder ${cyl}` : "Random or multiple cylinder misfire",
  causes: [
    "Spark plug or coil pack (petrol)",
    "Injector (diesel and petrol)",
    "Air leak or low compression",
  ],
  urgency: "stop",
  system: "engine",
  start: ENGINE_FLASH,
});

const CODES: Record<string, Entry> = {
  P0010: {
    meaning: "Camshaft position actuator circuit (bank 1)",
    causes: ["VANOS / VVT solenoid", "Wiring", "Low or dirty oil"],
    urgency: "soon",
    system: "engine",
    start: ENGINE_LIGHT,
  },
  P0011: {
    meaning: "Camshaft timing over-advanced (bank 1)",
    causes: ["Low or wrong oil", "VVT solenoid", "Timing chain stretch"],
    urgency: "soon",
    system: "engine",
    start: ENGINE_LIGHT,
  },
  P0016: {
    meaning: "Crankshaft and camshaft positions don't agree (bank 1)",
    causes: ["Timing chain or belt stretched or jumped", "Cam or crank sensor", "VVT fault"],
    urgency: "stop",
    system: "engine",
    start: ENGINE_LIGHT,
  },
  P0087: {
    meaning: "Fuel rail pressure too low",
    causes: ["Blocked fuel filter", "Weak fuel pump", "Pressure sensor or regulator"],
    urgency: "soon",
    system: "fuel",
    start: ENGINE_LIGHT,
  },
  P0088: {
    meaning: "Fuel rail pressure too high",
    causes: ["Pressure regulator", "Pressure sensor", "Wiring"],
    urgency: "soon",
    system: "fuel",
    start: ENGINE_LIGHT,
  },
  P0093: {
    meaning: "Fuel system leak detected (large leak)",
    causes: ["Leaking fuel pipe or injector seal", "Pressure regulator", "Pressure sensor"],
    urgency: "stop",
    system: "fuel",
  },
  P0101: {
    meaning: "Mass airflow (MAF) sensor reading out of range",
    causes: ["Dirty or failing MAF sensor", "Air leak after the sensor", "Blocked air filter"],
    urgency: "soon",
    system: "engine",
    start: ENGINE_LIGHT,
  },
  P0102: {
    meaning: "Mass airflow (MAF) sensor signal low",
    causes: ["MAF sensor", "Wiring or plug", "Air leak"],
    urgency: "soon",
    system: "engine",
    start: ENGINE_LIGHT,
  },
  P0106: {
    meaning: "Manifold pressure (MAP) sensor reading out of range",
    causes: ["MAP sensor", "Vacuum or boost leak", "Wiring"],
    urgency: "soon",
    system: "engine",
    start: ENGINE_LIGHT,
  },
  P0113: {
    meaning: "Intake air temperature sensor signal high",
    causes: ["Unplugged or failed sensor", "Wiring"],
    urgency: "monitor",
    system: "engine",
    start: ENGINE_LIGHT,
  },
  P0117: {
    meaning: "Coolant temperature sensor signal low",
    causes: ["Coolant temperature sensor", "Wiring short"],
    urgency: "soon",
    system: "cooling",
    start: ENGINE_LIGHT,
  },
  P0118: {
    meaning: "Coolant temperature sensor signal high",
    causes: ["Coolant temperature sensor", "Broken wire or plug"],
    urgency: "soon",
    system: "cooling",
    start: ENGINE_LIGHT,
  },
  P0121: {
    meaning: "Throttle or pedal position sensor reading out of range",
    causes: ["Throttle body", "Pedal sensor", "Wiring"],
    urgency: "soon",
    system: "engine",
    start: ENGINE_LIGHT,
  },
  P0128: {
    meaning: "Engine isn't warming up enough (thermostat)",
    causes: ["Thermostat stuck open", "Coolant temperature sensor"],
    urgency: "monitor",
    system: "cooling",
    start: ENGINE_LIGHT,
  },
  P0130: {
    meaning: "Oxygen (lambda) sensor circuit, before the cat (bank 1)",
    causes: ["Lambda sensor", "Wiring", "Exhaust leak"],
    urgency: "soon",
    system: "exhaust",
    start: ENGINE_LIGHT,
  },
  P0133: {
    meaning: "Oxygen (lambda) sensor slow to respond (bank 1, before the cat)",
    causes: ["Ageing lambda sensor", "Exhaust leak"],
    urgency: "soon",
    system: "exhaust",
    start: ENGINE_LIGHT,
  },
  P0135: {
    meaning: "Oxygen (lambda) sensor heater circuit (bank 1, before the cat)",
    causes: ["Lambda sensor heater failed", "Fuse or wiring"],
    urgency: "soon",
    system: "exhaust",
    start: ENGINE_LIGHT,
  },
  P0141: {
    meaning: "Oxygen (lambda) sensor heater circuit (bank 1, after the cat)",
    causes: ["Rear lambda sensor heater failed", "Fuse or wiring"],
    urgency: "soon",
    system: "exhaust",
    start: ENGINE_LIGHT,
  },
  P0171: {
    meaning: "Engine running lean (too much air) on bank 1",
    causes: ["Air or vacuum leak", "Dirty MAF sensor", "Weak fuel pump or blocked filter"],
    urgency: "soon",
    system: "engine",
    start: ENGINE_LIGHT,
  },
  P0172: {
    meaning: "Engine running rich (too much fuel) on bank 1",
    causes: ["Leaking injector", "MAF or lambda sensor", "Blocked air filter"],
    urgency: "soon",
    system: "engine",
    start: ENGINE_LIGHT,
  },
  P0174: {
    meaning: "Engine running lean (too much air) on bank 2",
    causes: ["Air or vacuum leak", "Dirty MAF sensor", "Weak fuel pump"],
    urgency: "soon",
    system: "engine",
    start: ENGINE_LIGHT,
  },
  P0175: {
    meaning: "Engine running rich (too much fuel) on bank 2",
    causes: ["Leaking injector", "MAF or lambda sensor"],
    urgency: "soon",
    system: "engine",
    start: ENGINE_LIGHT,
  },
  P0191: {
    meaning: "Fuel rail pressure sensor reading out of range",
    causes: ["Pressure sensor", "Low fuel pressure", "Wiring"],
    urgency: "soon",
    system: "fuel",
    start: ENGINE_LIGHT,
  },
  P0217: {
    meaning: "Engine overheating",
    causes: ["Low coolant", "Cooling fan", "Water pump or thermostat"],
    urgency: "stop",
    system: "cooling",
    start: { area: "overheating", answers: {} },
  },
  P0234: {
    meaning: "Turbo overboost",
    causes: ["Sticking turbo vanes or wastegate", "Boost control valve", "Boost sensor"],
    urgency: "soon",
    system: "engine",
    start: ENGINE_LIGHT,
  },
  P0299: {
    meaning: "Turbo underboost (not enough boost)",
    causes: ["Split boost hose or intercooler pipe", "Sticking turbo vanes", "Worn turbo"],
    urgency: "soon",
    system: "engine",
    start: { area: "driving", answers: { feel: "no_power" } },
  },
  P0300: misfire(""),
  P0325: {
    meaning: "Knock sensor circuit (bank 1)",
    causes: ["Knock sensor", "Wiring"],
    urgency: "soon",
    system: "engine",
    start: ENGINE_LIGHT,
  },
  P0335: {
    meaning: "Crankshaft position sensor circuit",
    causes: ["Crank sensor", "Wiring", "Damaged reluctor ring"],
    urgency: "soon",
    system: "engine",
    start: { area: "wont_start", answers: { what: "cranks" } },
  },
  P0340: {
    meaning: "Camshaft position sensor circuit (bank 1)",
    causes: ["Cam sensor", "Wiring", "Timing chain or belt"],
    urgency: "soon",
    system: "engine",
    start: ENGINE_LIGHT,
  },
  P0380: {
    meaning: "Glow plug circuit",
    causes: ["Glow plug", "Glow plug relay or module", "Wiring"],
    urgency: "soon",
    system: "engine",
    start: { area: "warning_light", answers: { which: "coil" } },
  },
  P0401: {
    meaning: "EGR flow too low",
    causes: ["EGR valve clogged with soot", "Blocked EGR cooler or pipes"],
    urgency: "soon",
    system: "exhaust",
    start: ENGINE_LIGHT,
  },
  P0402: {
    meaning: "EGR flow too high",
    causes: ["EGR valve stuck open", "EGR control solenoid"],
    urgency: "soon",
    system: "exhaust",
    start: ENGINE_LIGHT,
  },
  P0403: {
    meaning: "EGR control circuit",
    causes: ["EGR valve motor", "Wiring"],
    urgency: "soon",
    system: "exhaust",
    start: ENGINE_LIGHT,
  },
  P0420: {
    meaning: "Catalytic converter not working well enough (bank 1)",
    causes: ["Worn catalytic converter", "Rear lambda sensor", "Exhaust leak"],
    urgency: "soon",
    system: "exhaust",
    start: ENGINE_LIGHT,
  },
  P0430: {
    meaning: "Catalytic converter not working well enough (bank 2)",
    causes: ["Worn catalytic converter", "Rear lambda sensor", "Exhaust leak"],
    urgency: "soon",
    system: "exhaust",
    start: ENGINE_LIGHT,
  },
  P0441: {
    meaning: "Evaporative (EVAP) system purge flow incorrect",
    causes: ["Purge valve", "Split vapour hose"],
    urgency: "monitor",
    system: "fuel",
    start: ENGINE_LIGHT,
  },
  P0442: {
    meaning: "Small leak in the fuel vapour (EVAP) system",
    causes: ["Fuel cap not sealing", "Cracked vapour hose", "Purge valve"],
    urgency: "monitor",
    system: "fuel",
    start: ENGINE_LIGHT,
  },
  P0455: {
    meaning: "Large leak in the fuel vapour (EVAP) system",
    causes: ["Fuel cap loose or missing", "Disconnected vapour hose", "Purge valve"],
    urgency: "monitor",
    system: "fuel",
    start: ENGINE_LIGHT,
  },
  P0456: {
    meaning: "Very small leak in the fuel vapour (EVAP) system",
    causes: ["Fuel cap seal", "Tiny crack in a vapour hose"],
    urgency: "monitor",
    system: "fuel",
    start: ENGINE_LIGHT,
  },
  P0471: {
    meaning: "Exhaust pressure sensor reading out of range",
    causes: ["DPF pressure sensor", "Split or blocked sensor pipe", "Blocked DPF"],
    urgency: "soon",
    system: "exhaust",
    start: { area: "warning_light", answers: { which: "dpf" } },
  },
  P0480: {
    meaning: "Cooling fan control circuit",
    causes: ["Fan relay or fuse", "Fan motor or control module", "Wiring"],
    urgency: "soon",
    system: "cooling",
    start: { area: "overheating", answers: { when: "traffic" } },
  },
  P0500: {
    meaning: "Vehicle speed sensor",
    causes: ["Wheel or gearbox speed sensor", "Wiring", "ABS module fault"],
    urgency: "soon",
    system: "electrical",
    start: ENGINE_LIGHT,
  },
  P0505: {
    meaning: "Idle control system",
    causes: ["Dirty throttle body", "Idle valve", "Air leak"],
    urgency: "monitor",
    system: "engine",
    start: ENGINE_LIGHT,
  },
  P0507: {
    meaning: "Idle speed higher than expected",
    causes: ["Air leak", "Dirty throttle body"],
    urgency: "monitor",
    system: "engine",
    start: ENGINE_LIGHT,
  },
  P0562: {
    meaning: "System voltage low",
    causes: ["Weak battery", "Alternator not charging", "Poor battery terminals"],
    urgency: "soon",
    system: "electrical",
    start: { area: "warning_light", answers: { which: "battery" } },
  },
  P0563: {
    meaning: "System voltage high",
    causes: ["Alternator regulator", "Wrong battery coding (some BMWs)"],
    urgency: "soon",
    system: "electrical",
    start: { area: "warning_light", answers: { which: "battery" } },
  },
  P0571: {
    meaning: "Brake light switch circuit",
    causes: ["Brake light switch", "Wiring"],
    urgency: "soon",
    system: "electrical",
    start: ENGINE_LIGHT,
  },
  P0600: {
    meaning: "Engine computer communication link fault",
    causes: ["Wiring or plug", "Low battery voltage", "Engine computer"],
    urgency: "soon",
    system: "electrical",
  },
  P0606: {
    meaning: "Engine computer internal fault",
    causes: ["Low battery voltage during a restart", "Engine computer (ECU)"],
    urgency: "soon",
    system: "electrical",
  },
  P0670: {
    meaning: "Glow plug control module circuit",
    causes: ["Glow plug module", "Wiring"],
    urgency: "soon",
    system: "engine",
    start: { area: "warning_light", answers: { which: "coil" } },
  },
  P0700: {
    meaning: "Gearbox computer has stored a fault",
    causes: ["Read the gearbox computer for the exact code", "Low fluid", "Sensor or solenoid"],
    urgency: "soon",
    system: "gearbox",
    start: { area: "gearbox", answers: { type: "auto" } },
  },
  P0715: {
    meaning: "Gearbox input speed sensor circuit",
    causes: ["Speed sensor", "Wiring", "Valve body or mechatronic unit"],
    urgency: "soon",
    system: "gearbox",
    start: { area: "gearbox", answers: { type: "auto" } },
  },
  P0730: {
    meaning: "Incorrect gear ratio (gearbox slipping)",
    causes: ["Low or old gearbox fluid", "Worn clutches inside the gearbox", "Solenoid"],
    urgency: "soon",
    system: "gearbox",
    start: { area: "gearbox", answers: { type: "auto", symptom: "slipping" } },
  },
  P0740: {
    meaning: "Torque converter clutch circuit",
    causes: ["Torque converter solenoid", "Wiring", "Gearbox fluid"],
    urgency: "soon",
    system: "gearbox",
    start: { area: "gearbox", answers: { type: "auto" } },
  },
  P0741: {
    meaning: "Torque converter clutch slipping or stuck off",
    causes: ["Worn or old gearbox fluid", "Torque converter", "Solenoid"],
    urgency: "soon",
    system: "gearbox",
    start: { area: "gearbox", answers: { type: "auto", symptom: "judder" } },
  },
  P2002: {
    meaning: "Diesel particulate filter (DPF) not working well enough (bank 1)",
    causes: ["DPF full or damaged", "DPF pressure sensor", "Lots of short trips"],
    urgency: "soon",
    system: "exhaust",
    start: { area: "warning_light", answers: { which: "dpf" } },
  },
  P2096: {
    meaning: "Fuel mix too lean after the cat (bank 1)",
    causes: ["Exhaust leak", "Air leak", "Lambda sensor"],
    urgency: "soon",
    system: "exhaust",
    start: ENGINE_LIGHT,
  },
  P2097: {
    meaning: "Fuel mix too rich after the cat (bank 1)",
    causes: ["Lambda sensor", "Leaking injector", "Worn catalytic converter"],
    urgency: "soon",
    system: "exhaust",
    start: ENGINE_LIGHT,
  },
  P2187: {
    meaning: "Running lean at idle (bank 1)",
    causes: ["Vacuum or crankcase breather leak", "Dirty MAF sensor"],
    urgency: "soon",
    system: "engine",
    start: ENGINE_LIGHT,
  },
  P2188: {
    meaning: "Running rich at idle (bank 1)",
    causes: ["Leaking injector", "Purge valve stuck open", "MAF sensor"],
    urgency: "soon",
    system: "engine",
    start: ENGINE_LIGHT,
  },
  P2279: {
    meaning: "Intake air leak",
    causes: ["Split intake or breather hose", "Leaking intake gasket"],
    urgency: "soon",
    system: "engine",
    start: ENGINE_LIGHT,
  },
  P242F: {
    meaning: "DPF restricted by ash",
    causes: ["DPF full of ash (needs cleaning or replacing)", "High mileage"],
    urgency: "soon",
    system: "exhaust",
    start: { area: "warning_light", answers: { which: "dpf" } },
  },
  P2452: {
    meaning: "DPF pressure sensor circuit",
    causes: ["DPF pressure sensor", "Split sensor pipe", "Wiring"],
    urgency: "soon",
    system: "exhaust",
    start: { area: "warning_light", answers: { which: "dpf" } },
  },
  P2453: {
    meaning: "DPF pressure sensor reading out of range",
    causes: ["DPF pressure sensor", "Blocked or split sensor pipe", "Blocked DPF"],
    urgency: "soon",
    system: "exhaust",
    start: { area: "warning_light", answers: { which: "dpf" } },
  },
  P2463: {
    meaning: "DPF blocked with soot",
    causes: [
      "Short trips stopping it cleaning itself",
      "Failed regeneration",
      "EGR or injector fault",
    ],
    urgency: "soon",
    system: "exhaust",
    start: { area: "warning_light", answers: { which: "dpf" } },
  },
  P20EE: {
    meaning: "AdBlue (SCR) catalyst not working well enough (bank 1)",
    causes: ["Poor AdBlue quality", "AdBlue injector or pump", "NOx sensor"],
    urgency: "soon",
    system: "exhaust",
    start: ENGINE_LIGHT,
  },
  P0A80: {
    meaning: "Hybrid battery needs replacing",
    causes: ["Weak hybrid battery cells", "Battery cooling fan blocked"],
    urgency: "soon",
    system: "electrical",
  },
  P0AA6: {
    meaning: "Hybrid high-voltage isolation fault",
    causes: ["Damaged high-voltage cable or part", "Inverter or air-con compressor"],
    urgency: "stop",
    system: "electrical",
  },
  U0001: {
    meaning: "High-speed data network (CAN bus) fault",
    causes: ["Low battery voltage", "Wiring or plug", "A failing control module"],
    urgency: "soon",
    system: "electrical",
  },
  U0100: {
    meaning: "Lost communication with the engine computer",
    causes: ["Low battery voltage", "Wiring or plug", "Engine computer"],
    urgency: "soon",
    system: "electrical",
  },
  U0101: {
    meaning: "Lost communication with the gearbox computer",
    causes: ["Low battery voltage", "Wiring or plug", "Gearbox computer"],
    urgency: "soon",
    system: "electrical",
  },
  U0121: {
    meaning: "Lost communication with the ABS module",
    causes: ["Low battery voltage", "Wiring or plug", "ABS module"],
    urgency: "soon",
    system: "brakes",
    start: { area: "warning_light", answers: { which: "abs" } },
  },
  U0140: {
    meaning: "Lost communication with the body control module",
    causes: ["Low battery voltage", "Water in a module or plug", "Body module"],
    urgency: "soon",
    system: "electrical",
  },
  U0155: {
    meaning: "Lost communication with the instrument cluster",
    causes: ["Low battery voltage", "Wiring", "Instrument cluster"],
    urgency: "soon",
    system: "electrical",
  },
};

for (let n = 1; n <= 12; n++) CODES[`P03${String(n).padStart(2, "0")}`] = misfire(String(n));
for (let n = 1; n <= 8; n++)
  CODES[`P020${n}`] = {
    meaning: `Injector circuit, cylinder ${n}`,
    causes: ["Injector", "Injector wiring or plug"],
    urgency: "soon",
    system: "fuel",
    start: ENGINE_LIGHT,
  };
for (let n = 1; n <= 8; n++)
  CODES[`P067${n}`] = {
    meaning: `Glow plug circuit, cylinder ${n}`,
    causes: ["Glow plug", "Glow plug wiring"],
    urgency: "soon",
    system: "engine",
    start: { area: "warning_light", answers: { which: "coil" } },
  };

/** What each group of generic codes is about, for codes we don't list. */
function groupOf(code: string): Entry {
  const letter = code[0]!;
  const second = code[1]!;
  const third = code[2]!;
  if (letter === "P" && (second === "1" || (second === "3" && third <= "3"))) {
    return {
      meaning: "A maker-specific engine or gearbox code",
      causes: [
        "The meaning depends on your make. A garage or a make-specific code reader can read it",
      ],
      urgency: "soon",
      system: "engine",
      start: ENGINE_LIGHT,
      maker: true,
    };
  }
  if (letter === "P") {
    const g = second === "0" ? third : second === "2" ? "2x" : second;
    const groups: Record<string, [string, string]> = {
      "0": ["Fuel, air or emissions control", "engine"],
      "1": ["Fuel and air measuring (sensors)", "engine"],
      "2": ["Fuel injectors or fuel and air measuring", "fuel"],
      "3": ["Ignition or misfire", "engine"],
      "4": ["Emissions control (EGR, catalyst, EVAP)", "exhaust"],
      "5": ["Speed, idle control or switches", "engine"],
      "6": ["Engine computer or its outputs", "electrical"],
      "7": ["Gearbox", "gearbox"],
      "8": ["Gearbox", "gearbox"],
      "9": ["Gearbox", "gearbox"],
      A: ["Hybrid or electric drive", "electrical"],
      B: ["Hybrid or electric drive", "electrical"],
      C: ["Hybrid or electric drive", "electrical"],
      "2x": ["Fuel, air or emissions (often DPF, EGR or turbo)", "engine"],
    };
    const [meaning, system] = groups[g] ?? ["Engine or gearbox", "engine"];
    return {
      meaning: `${meaning} fault`,
      causes: ["Get the full code read; a garage can tell you the exact part"],
      urgency: "soon",
      system,
      start: system === "gearbox" ? { area: "gearbox", answers: {} } : ENGINE_LIGHT,
      general: true,
    };
  }
  if (letter === "U") {
    return {
      meaning:
        second === "0"
          ? "Communication fault between the car's computers"
          : "A maker-specific communication fault",
      causes: ["Low or weak battery is a common trigger", "Wiring or a failing module"],
      urgency: "soon",
      system: "electrical",
      general: true,
      maker: second !== "0",
    };
  }
  if (letter === "C") {
    return {
      meaning: "Chassis fault (ABS, brakes, steering or suspension)",
      causes: ["The exact meaning depends on your make. Often a wheel speed sensor"],
      urgency: "soon",
      system: "brakes",
      start: { area: "warning_light", answers: { which: "abs" } },
      general: true,
    };
  }
  return {
    meaning: "Body fault (airbags, seats, locks, lights or comfort)",
    causes: ["The exact meaning depends on your make"],
    urgency: "soon",
    system: "electrical",
    general: true,
  };
}

const OBD = /\b([PCBU])([0-3][0-9A-F]{3})\b/gi;
// BMW and some others show 4–6 hex digit codes (e.g. 600C, 2A82). Needs a
// digit and a letter so plain numbers and words are left alone.
const HEX = /\b(?=[0-9A-F]*\d)(?=[0-9A-F]*[A-F])[0-9A-F]{4,6}\b/g;

/** Every fault code in the text, standard ones first, each once. */
export function findCodes(text: string): CodeInfo[] {
  const seen = new Set<string>();
  const out: CodeInfo[] = [];
  for (const m of text.matchAll(OBD)) {
    const code = `${m[1]}${m[2]}`.toUpperCase();
    if (seen.has(code)) continue;
    seen.add(code);
    out.push({ code, ...(CODES[code] ?? groupOf(code)) });
  }
  for (const m of text.toUpperCase().matchAll(HEX)) {
    const code = m[0];
    // "420d", "330e": model badges, not codes.
    if (/^[1-8][1-5]\d[DE]$/.test(code)) continue;
    if (seen.has(code) || out.some((c) => c.code.slice(1) === code)) continue;
    seen.add(code);
    out.push({
      code,
      meaning: "A maker-specific code (BMW, Mini and others use this style)",
      causes: [
        "It needs a make-specific reader (e.g. ISTA for BMW). Tell us the warning or symptom below and we'll narrow it down",
      ],
      urgency: "soon",
      system: "other",
      maker: true,
      general: true,
    });
  }
  return out.slice(0, 6);
}

/** The urgency of the worst code. */
export function worstUrgency(codes: CodeInfo[]): CodeInfo["urgency"] | null {
  if (codes.some((c) => c.urgency === "stop")) return "stop";
  if (codes.some((c) => c.urgency === "soon")) return "soon";
  return codes.length ? "monitor" : null;
}

/** Petrol-only causes are dropped for diesels and EVs, and the other way round. */
export function causesFor(info: CodeInfo, powertrain: Powertrain | null): string[] {
  return info.causes.filter((c) => {
    if (powertrain === "diesel" && /\(petrol\)/i.test(c)) return false;
    if ((powertrain === "petrol" || powertrain === "hybrid") && /\(diesel\)/i.test(c)) return false;
    return true;
  });
}
