// "Describe it in your own words" for Fix a problem. Reads plain text (as
// owners write it in Facebook groups) and picks the right kind of problem plus
// any answers it can be sure of, so the member skips straight to the questions
// that are left. Rule-based: no AI and nothing leaves the phone. Anything it
// isn't sure about is left for the member to tap.

import {
  findArea,
  gearboxAnswer,
  questionsFor,
  type Answer,
  type Area,
  type Gearbox,
  type Powertrain,
} from "@/lib/diagnosis";
import { findCodes, type CodeInfo } from "@/lib/faultCodes";

type Rule = [RegExp, string];

// Which kind of problem. Each match adds a point; the strongest wins.
const AREA_RULES: [string, RegExp, number][] = [
  [
    "warning_light",
    /\b(warning|dash(board)?|eml|check engine|mil)\b.{0,20}\b(light|lamp|symbol)|\blights? (on|came on|is on|has come on|flashing|keeps coming on)\b|\b(engine|abs|airbag|oil|battery|brake|epc|dpf|tyre|tpms|traction|esp|dsc|glow ?plug|coil|spanner|service|parking brake|handbrake|e-?brake|epb|steering|gearbox|temp(erature)?) (warning |management )?(light|lamp|symbol|warning)\b|\blit up\b/i,
    3,
  ],
  ["warning_light", /\b(light|lamp|warning|message|chime|ding(ing)?|beep(ing)?)\b/i, 1],
  ["leak", /\b(leak(ing|s)?|puddle|drip(ping|s)?|pool of|fluid (under|on the floor))\b/i, 3],
  [
    "noise",
    /\b(nois[ey]|sound|squeal(ing)?|squeak(ing)?|grind(ing)?|knock(ing)?|clunk(ing)?|rattl(e|ing)|tick(ing)?|tapping|whin(e|ing)|hum(ming)?|drone|droning|whir+(ing)?|click(ing|s)?|creak(ing)?|roar(ing)?|scrap(e|ing)|whistl(e|es|ing)|whoosh(ing)?|turbo)\b/i,
    2,
  ],
  ["smoke", /\b(smoke|smoking|smell(s|ing)?|burning|fumes)\b/i, 2],
  [
    "wont_start",
    /\b(won'?t|wont|will not|doesn'?t|does not|not|cannot|can'?t|isn'?t) (start|fire|turn over|crank|go into ready|power on)|\bnon[- ]?starter\b|\bno start\b|\bdead\b|\bflat battery\b/i,
    4,
  ],
  [
    "driving",
    /\b(pulls? (to|left|right)|pulling (to|left|right)|vibrat(e|es|ion|ing)|shak(e|es|ing)|shudder(s|ing)?|wobbl(e|es|ing)|judder(s|ing)?|no power|lack of power|losing power|lost power|limp mode|limp home|heavy steering|steering (is )?heavy|wander(s|ing)?|hesitat(e|es|ion|ing)|flat spot)\b/i,
    3,
  ],
  [
    "overheating",
    /\b(overheat(s|ing|ed)?|running hot|temp(erature)? (gauge )?(high|rising|in the red|going up)|boil(s|ing|ed)? over|steam(ing)?)\b/i,
    4,
  ],
  [
    "electrical",
    /\b(battery (keeps )?(going |goes )?flat|drain(s|ing)?|fuse|window (won'?t|stuck|not)|central locking|lights? (out|not working|flicker(s|ing)?|dim(s|ming)?)|screen|infotainment|bluetooth|carplay|android auto|won'?t charge|not charging|charging (impossible|fault|failed|error|problem)|charge (flap|port|door|cable)|flap won'?t open)\b/i,
    3,
  ],
  [
    "gearbox",
    /\b(gear ?box|gears?|clutch|dsg|s ?tronic|powershift|auto ?box|automatic|transmission|slipping|crunch(es|ing)?|won'?t go into gear|jolt(s|ing|ed)?|jerk(s|y|ing)?)\b/i,
    2,
  ],
  [
    "brakes",
    /\b(brak(e|es|ing)|pedal (is )?(soft|spongy|to the floor|sinks)|handbrake|discs?|pads?|calipers?)\b/i,
    2,
  ],
];

// Answers we can read from the words, per kind of problem and question.
const ANSWER_RULES: Record<string, Record<string, Rule[]>> = {
  warning_light: {
    which: [
      [
        /\b(parking brake|park brake|e-?brake|epb|electronic handbrake|handbrake (light|warning|fault|message))\b/i,
        "epb",
      ],
      [/\babs\b/i, "abs"],
      [/\bairbag|srs\b/i, "airbag"],
      [/\b(tyre|tire|tpms)\b.{0,15}\b(light|pressure|warning)|\btpms\b/i, "tyre"],
      [/\b(traction|esp|dsc|stability control|skid(ding)? car)\b/i, "traction"],
      [/\bepc\b/i, "epc"],
      [/\bdpf\b|particulate/i, "dpf"],
      [/\b(glow ?plug|coil) (light|warning|symbol)\b/i, "coil"],
      [/\b(pads?|brake wear) (light|warning)\b/i, "pads"],
      [/\b(red )?brake (light|warning|symbol)\b|\(!\)/i, "brake"],
      [/\b(oil level|amber oil|yellow oil|low oil level)\b/i, "oil_level"],
      [/\b(oil (pressure )?(light|warning|can)|red oil)\b/i, "oil"],
      [/\b(temp(erature)?|coolant|thermometer) (light|warning)\b/i, "temp"],
      [/\b(steering) (light|warning|wheel !|fault)\b|power steering/i, "steering"],
      [/\b(gearbox|transmission|drivetrain|gear) (light|warning|fault|malfunction)\b/i, "gearbox"],
      [/\b(turtle|reduced power)\b/i, "ev_turtle_light"],
      [/\b(check ev|ev system|electric system|hybrid system) (light|warning|fault)?/i, "ev_check"],
      [/\b(battery|charging) (light|warning)\b/i, "battery"],
      [/\b(key) (light|warning|not detected|not found)\b/i, "key"],
      [/\b(bulb|lamp) (light|warning|out)\b/i, "bulb"],
      [/\b(service|spanner|inspection) (light|due|warning|indicator)\b/i, "service"],
      [/\b(engine (management )?(light|warning)|eml|check engine|mil)\b/i, "engine"],
    ],
    flashing: [
      [/\bflash(es|ing)? (then|and then) (stays?|steady|solid)/i, "flash_then_steady"],
      [/\bflash(es|ing|y)?\b|\bblink(s|ing)?\b/i, "flashing"],
      [
        /\b(comes and goes|on and off|off and on|now and then|intermittent(ly)?|sometimes)\b/i,
        "comes_goes",
      ],
      [/\b(stays? on|steady|solid|constant(ly)?|permanently)\b/i, "steady"],
    ],
    others: [
      [
        /\b(all the lights|lots of (warning )?lights|loads of (warning )?lights|christmas tree|every light)\b/i,
        "lots",
      ],
    ],
    driving: [
      [
        /\b(limp mode|limp home|no power|lost power|losing power|down on power|lack of power|reduced power)\b/i,
        "no_power",
      ],
      [/\b(misfir(e|es|ing)|running rough|runs rough|shak(e|es|ing)|lumpy)\b/i, "shaking"],
      [/\b(heavy steering|steering (is |went |gone )?heavy)\b/i, "heavy_steering"],
      [/\b(stuck in (a )?gear|jerky (changes|gear)|harsh (changes|shifts?))\b/i, "stuck_gear"],
      [/\b(pedal (is )?(soft|spongy|sinks)|pulls (when|under) braking)\b/i, "pulls_brake"],
      [/\b(lights? (dim|flicker)|electrics? (acting up|playing up|going mad))\b/i, "dim_lights"],
      [/\b(won'?t start|hard to start|key not (found|detected))\b/i, "wont_start"],
      [/\b(drives? (fine|normal(ly)?)|seems? (fine|normal)|no difference)\b/i, "normal"],
    ],
  },
  leak: {
    colour: [
      [
        /\b(smells? of (petrol|diesel|fuel)|fuel smell|petrol smell|diesel smell)\b/i,
        "smells_fuel",
      ],
      [/\b(green|pink|orange|yellow|sweet)\b/i, "green_pink"],
      [/\bblue\b/i, "blue"],
      [/\bred(dish)?\b/i, "red"],
      [/\b(brown|black|oily|oil)\b/i, "brown_black"],
      [/\b(clear|water)\b/i, "clear_water"],
    ],
    where: [
      [/\b(near|by|behind|at) (a|one|the) (front |rear |back )?wheel\b/i, "near_wheel"],
      [/\b(passenger (side|footwell))\b/i, "front_passenger"],
      [/\b(back|rear|exhaust|tailpipe)\b/i, "back"],
      [/\b(under the engine|under the bonnet|front)\b/i, "front_middle"],
      [/\bmiddle\b/i, "middle"],
    ],
    when: [
      [/\b(air ?con|a\/c|hot day)\b/i, "after_ac"],
      [
        /\b(level (keeps )?(dropping|going down)|keeps dropping|topping (it )?up)\b/i,
        "level_dropping",
      ],
      [/\b(short trips|cold morning)\b/i, "short_trips"],
    ],
  },
  noise: {
    sound: [
      [/\b(squeal(ing)?|squeak(ing)?|screech(ing)?)\b/i, "squeal"],
      [/\bgrind(ing|s)?\b|\bscrap(e|ing)\b/i, "grind"],
      [/\bknock(ing|s)?\b|\bbang(ing|s)?\b/i, "knock"],
      [/\b(clunk(ing|s)?|click(ing|s)?)\b/i, "clunk"],
      [/\brattl(e|ing|es)\b/i, "rattle"],
      [/\b(turbo|whistl(e|es|ing)|whoosh(ing)?|siren|spool(ing)?)\b/i, "whistle"],
      [/\b(whin(e|ing|es))\b/i, "whine"],
      [/\b(hum(ming)?|drone|droning|roar(ing)?|whir+(ing)?|rumbl(e|ing))\b/i, "hum"],
      [/\b(tick(ing)?|tapping|tap(s)?|clatter(ing)?)\b/i, "tick"],
    ],
    when: [
      [/\b(brak(e|es|ing)|when i stop|slowing down)\b/i, "braking"],
      [/\b(turn(ing|s)?|full lock|corner(ing|s)?|steering|parking)\b/i, "turning"],
      [/\b(bumps?|potholes?|speed humps?|rough roads?)\b/i, "bumps"],
      [/\b(cold start|first start|when cold|in the morning)\b/i, "cold_start"],
      [/\b(at idle|while idling|idling|on idle|idle|tickover|tick-over)\b/i, "idle"],
      [
        /\b(on start|on startup|start-?up|when (i |you )?start(s|ing)?( it| the (car|engine))?|on ignition|shut(ting)? (it )?off|switch(ing)? off)\b/i,
        "startup",
      ],
      [/\b(accelerat(e|es|ing|ion)|under load|put my foot down|pulling away)\b/i, "accelerating"],
      [/\b(at speed|motorway|\d{2} ?mph|faster i go|gets louder)\b/i, "speed"],
      [
        /\b(rev(s|ving)?|engine speed|rpm)\b.{0,35}\b(parked|stationary|in neutral)\b|\b(parked|stationary|in neutral)\b.{0,35}\b(rev(s|ving)?|engine speed|rpm)\b/i,
        "revving",
      ],
      [/\b(low speed|slow speed|walking pace)\b/i, "low_speed"],
    ],
    severity: [
      [/\b(red oil pressure (light|warning)|oil pressure warning while running)\b/i, "oil_warning"],
      [
        /\b(heavy|persistent|severe|loud|worsening) (engine )?(knock(ing)?|clunk(ing)?)\b|\bknock(ing)?\b.{0,22}\b(getting worse|won't stop|does not stop|persistent)\b/i,
        "heavy_knock",
      ],
    ],
    where: [
      [/\b(wheel|corner)\b/i, "wheel"],
      [/\b(engine|bonnet)\b/i, "engine_bay"],
      [/\b(underneath|under the car|prop(shaft)?|transfer (box|case)|exhaust)\b/i, "underneath"],
    ],
  },
  smoke: {
    what: [
      [/\b(thick white|white smoke|plumes of white)\b/i, "white_thick"],
      [/\b(white vapou?r|steam from the exhaust|cold mornings?)\b/i, "white_thin"],
      [/\b(blue|grey|gray) smoke\b/i, "blue"],
      [/\bblack smoke\b/i, "black"],
      [/\bsmell(s|ing)?\b(?!.*\bsmoke\b)/i, "smell_only"],
    ],
    smell: [
      [/\b(clutch|burnt (paper|carpet)|burning (paper|carpet))\b/i, "burnt_paper"],
      [/\b(plastic|electrical (smell|burning))\b/i, "plastic"],
      [/\b(eggs?|sulph|sulf)/i, "eggs"],
      [/\b(sweet|syrup|maple|antifreeze|coolant)\b/i, "sweet"],
      [/\b(hot oil|burning oil|oil smell)\b/i, "oil"],
      [/\b(hot (brake|wheel|metal)|brake smell)\b/i, "hot_wheel"],
    ],
    when: [
      [/\b(start(ing)?[- ]?up|when i start|first start)\b/i, "startup"],
      [/\b(accelerat(e|ing)|put my foot down|under load)\b/i, "accelerating"],
      [/\b(all the time|constantly|even (when )?warm)\b/i, "all_time"],
      [/\b(hills?|traffic)\b/i, "hills_traffic"],
    ],
  },
  wont_start: {
    what: [
      [/\b(won'?t|not|doesn'?t) go into ready|\bnot ready\b/i, "no_ready"],
      [
        /\b(starts (then|and then) (dies|cuts out|stalls)|cuts out|stalls straight away)\b/i,
        "starts_dies",
      ],
      [/\b(click(s|ing)?)\b/i, "clicks"],
      [/\b(slow(ly)? (to )?(crank|turn)|turns over slow(ly)?|struggl(es|ing) to turn)\b/i, "slow"],
      [/\b(cranks?|turns over)\b/i, "cranks"],
      [/\b(nothing at all|completely dead|totally dead|no lights|dead)\b/i, "nothing"],
    ],
    conditions: [
      [/\b(cold|frost(y)?|freezing)\b/i, "cold"],
      [/\b(not (been )?(used|driven)|sat (for|a)|left for)\b/i, "sat"],
      [/\b(low on fuel|no fuel|ran out|empty tank)\b/i, "low_fuel"],
      [/\b(immobili[sz]er|key not (found|detected)|key (warning|light))\b/i, "key_warning"],
      [/\b(plugged in|cable (still )?(in|connected))\b/i, "plugged"],
    ],
    jump: [
      [/\b(jump(ed)? (it )?(and it )?(started|worked)|jump start(ed)? fine)\b/i, "jump_worked"],
      [/\b(jump(ed)?.{0,20}(didn'?t|won'?t|still|no (luck|joy)))\b/i, "jump_failed"],
    ],
  },
  driving: {
    feel: [
      [/\b(pulls?|pulling) (to|left|right)\b/i, "pulls"],
      [/\b(judder(s|ing)? (when|pulling) (away|off)|judder pulling away)\b/i, "judder_pullaway"],
      [/\b(vibrat(e|es|ion|ing)|shak(e|es|ing)|wobbl(e|es|ing)|shudder(s|ing)?)\b/i, "vibration"],
      [
        /\b(no power|lack of power|losing power|lost power|limp mode|limp home|down on power|hesitat)/i,
        "no_power",
      ],
      [/\b(heavy steering|steering (is )?heavy)\b/i, "heavy_steering"],
    ],
    when: [
      [/\b(when|under) brak(e|ing)\b/i, "braking"],
      [
        /\b(\d{2} ?(-|to) ?\d{2} ?mph|at \d{2} ?mph|motorway speed|certain speed)\b/i,
        "certain_speed",
      ],
      [/\baccelerat(e|ing)\b/i, "accelerating"],
      [/\ball the time\b/i, "all_time"],
    ],
  },
  overheating: {
    when: [
      [/\b(traffic|stopped|idling|queue)\b/i, "traffic"],
      [/\b(long (drives?|journeys?)|hills?|motorway)\b/i, "long_drives"],
      [/\b(rapid charg(e|ing)|fast charg(e|ing))\b/i, "rapid"],
    ],
    coolant: [
      [
        /\b(keeps dropping|losing coolant|coolant (keeps )?(going down|disappearing))\b/i,
        "keeps_dropping",
      ],
      [/\b(low coolant|coolant (is )?(low|empty))\b/i, "low"],
      [/\b(coolant (is )?(fine|full|ok))\b/i, "fine"],
    ],
    other: [
      [/\bheater (blows |is )?cold\b/i, "heater_cold"],
      [/\bwhite smoke\b/i, "white_smoke"],
      [/\bsteam\b/i, "steam"],
    ],
  },
  electrical: {
    what: [
      [
        /\b(won'?t charge|not charging|charging (impossible|fault|failed|error|problem)|charge (flap|port|door)|flap won'?t open|charger won'?t)\b/i,
        "wont_charge",
      ],
      [
        /\b(flat (every|in the) mornings?|battery (keeps )?(going |goes )?flat|drain(s|ing)?)\b/i,
        "flat_mornings",
      ],
      [/\b(lights? (dim|flicker))/i, "dimming"],
      [/\b(window|central locking|door lock)\b/i, "window"],
      [/\b(bulb|headlight|brake light|indicator) (out|gone|not working)\b/i, "light_out"],
      [/\b(screen|infotainment|bluetooth|carplay|android auto|sat ?nav)\b/i, "screen"],
    ],
    where_fails: [
      [/\b(both|ac and dc|dc and ac|any charger|every charger)\b/i, "both"],
      [/\b(rapid|dc|supercharger|ionity|50 ?kw|150 ?kw)\b/i, "dc"],
      [/\b(home charger|wallbox|granny|3 ?pin|7 ?kw|ac charger|lamp ?post)\b/i, "ac"],
    ],
    message: [
      [/\b(flap|cable (won'?t|stuck|locked)|won'?t (release|unlock|lock))\b/i, "flap"],
      [/\b(too cold|too hot|battery (temp|cold|hot)|charging (limited|reduced))\b/i, "temp_msg"],
      [/\b(error|fault|impossible|failed|not possible)\b/i, "error_msg"],
    ],
    other_chargers: [
      [
        /\b(works (on|at) (another|other|a different)|fine (on|at) (another|other))\b/i,
        "works_elsewhere",
      ],
      [
        /\b(every charger|all chargers|any charger|tried (several|loads|lots|a few))\b/i,
        "fails_everywhere",
      ],
    ],
  },
  gearbox: {
    when_jerky: [
      [
        /\b(hard acceleration|accelerat(e|ing) hard|full throttle|foot down|flat out|kick ?down)\b/i,
        "hard_only",
      ],
      [/\b(normal driving|all the time|gentle|pulling away|every change)\b/i, "normal_too"],
    ],
    flare: [[/\brevs? (flare|jump|rise|shoot up)/i, "yes"]],
    context: [
      [
        /\b(after|since) (a |the |my )?(new battery|battery change|service|software|update|work|garage|fluid change|oil change)\b/i,
        "recent_work",
      ],
      [
        /\b(warning|gearbox (light|message|fault)|drivetrain malfunction|transmission (fault|malfunction))\b/i,
        "warning",
      ],
    ],
    type: [
      [/\b(dsg|s ?tronic|powershift|dual[- ]clutch|edc)\b/i, "dsg"],
      [/\b(torque converter|zf|aisin|cvt|steptronic)\b/i, "auto"],
      [/\b(auto(matic)?|auto ?box|tiptronic)\b/i, "auto_unsure"],
      [/\bmanual\b|\bclutch pedal\b/i, "manual"],
    ],
    symptom: [
      [/\b(slipping|revs (rise|go up) but)\b/i, "slipping"],
      [/\b(grind(s|ing)? (into|going into)|crunch(es|ing)?)\b/i, "grinding"],
      [/\bclutch pedal\b.{0,20}\b(spongy|sticking|stuck|floor)\b/i, "pedal"],
      [
        /\b(jerky|harsh|delayed|clunky) (changes|shifts?|gear)|\bjolt(s|ing|ed)?\b|\bjerk(s|ing|ed)?\b|\bthump(s|ing)?\b/i,
        "jerky",
      ],
      [/\bjudder(s|ing)?\b/i, "judder"],
    ],
  },
  brakes: {
    symptom: [
      [/\bpedal\b.{0,15}\b(soft|spongy|sinks|to the floor)\b/i, "soft_pedal"],
      [/\b(handbrake|parking brake) (is )?(weak|not holding|doesn'?t hold)\b/i, "handbrake"],
      [/\b(pulls? (to one side |left |right )?when braking)\b/i, "pulls"],
      [/\b(judder(s|ing)?|puls(e|ing)|vibrat(e|es|ing))\b/i, "judder"],
      [/\b(squeal(s|ing)?|grind(s|ing)?|squeak(s|ing)?)\b/i, "noise"],
    ],
    extra: [
      [/\b(hot|burning) smell\b/i, "hot_smell"],
      [/\bfluid (is )?low\b/i, "fluid_low"],
      [/\bwarning light\b/i, "warning"],
    ],
  },
};

export type Understood = {
  area: Area | null;
  answers: Answer[];
  codes: CodeInfo[];
  /** Short "what we read" labels, e.g. ["Warning light", "Parking brake"]. */
  read: string[];
};

/** Reads a description and returns the area, the answers it can be sure of and any codes. */
export function readDescription(
  text: string,
  powertrain: Powertrain | null,
  gearbox: Gearbox | null = null,
): Understood {
  const codes = findCodes(text);
  const t = text.replace(/\s+/g, " ").trim();
  const score = new Map<string, number>();
  for (const [id, re, pts] of AREA_RULES) if (re.test(t)) score.set(id, (score.get(id) ?? 0) + pts);
  // A brake warning light is a warning light, not a brakes problem.
  if ((score.get("warning_light") ?? 0) >= 3) score.set("brakes", (score.get("brakes") ?? 0) - 2);
  // "Charging impossible" on an EV is about charging, not starting.
  if (powertrain === "electric" && /charg/i.test(t))
    score.set("electrical", (score.get("electrical") ?? 0) + 2);
  let best: string | null = null;
  for (const [id, pts] of score) {
    if (pts < 2) continue;
    if (!best || pts > score.get(best)!) best = id;
  }
  if (!best && codes.length) best = codes.find((c) => c.start)?.start?.area ?? null;
  const area = best ? findArea(best, powertrain, gearbox) : null;

  const answers: Answer[] = area ? gearboxAnswer(area, gearbox) : [];
  const read: string[] = [];
  if (area) {
    read.push(area.label);
    const rules = ANSWER_RULES[area.id] ?? {};
    for (const q of area.questions) {
      if (answers.some((a) => a.questionId === q.id)) continue;
      const fromCode = codes.find((c) => c.start?.area === area!.id)?.start?.answers[q.id];
      const matchText =
        area.id === "noise" && q.id === "where" ? t.replace(/\bsteering wheel\b/gi, "steering") : t;
      const matches = (rules[q.id] ?? []).filter(([re]) => re.test(matchText));
      // A noise described in multiple situations, or with negation, is ambiguous.
      // Leave timing for the driver to choose rather than silently picking one.
      const ambiguousNoiseAnswer =
        area.id === "noise" &&
        ["when", "sound", "severity", "where"].includes(q.id) &&
        (new Set(matches.map(([, id]) => id)).size > 1 ||
          /\b(not|never|doesn't|does not|isn't|is not|no longer)\b/i.test(t));
      const hit = ambiguousNoiseAnswer ? undefined : (matches[0]?.[1] ?? fromCode);
      const opt = hit ? q.options.find((o) => o.id === hit) : undefined;
      if (!opt) continue;
      answers.push({ questionId: q.id, optionId: opt.id });
      read.push(opt.label);
    }
    // Red brake and ABS both named: that's its own answer.
    const others = area.questions.find((q) => q.id === "others");
    if (
      area.id === "warning_light" &&
      others &&
      !answers.some((a) => a.questionId === "others") &&
      /\bbrake\b/i.test(t) &&
      /\babs\b/i.test(t)
    ) {
      answers.push({ questionId: "others", optionId: "brake_abs" });
    }
  }
  // Drop answers to questions an earlier answer skips.
  const asked = area ? new Set(questionsFor(area, answers).map((q) => q.id)) : new Set<string>();
  const kept = answers.filter((a) => asked.has(a.questionId));
  return { area, answers: kept, codes, read };
}
