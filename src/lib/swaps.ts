export const MAX_SWAP_WANTED = 600;

export type SwapDetails = { open_to_swaps: boolean; swap_wanted: string };
export const EMPTY_SWAP: SwapDetails = { open_to_swaps: false, swap_wanted: "" };

export function isSwapListing(listing: { type: string; open_to_swaps: boolean; status: string }) {
  return listing.type === "car" && listing.open_to_swaps && listing.status === "active";
}

export function swapTags(text: string): string[] {
  return [...new Set(Array.from(text.matchAll(/(?:^|\s)#([a-z0-9_]+)/gi), (match) => (match[1] ?? "").toLowerCase()))].filter(Boolean);
}

export function appendSwapTags(description: string, tags: string): string {
  const existing = new Set(swapTags(description));
  const added = swapTags(tags.split(/[\s,]+/).filter(Boolean).map((tag) => `#${tag.replace(/^#/, "")}`).join(" "))
    .filter((tag) => !existing.has(tag));
  return [description.trim(), added.map((tag) => `#${tag}`).join(" ")].filter(Boolean).join("\n\n");
}

/** A conversion updates this advert, never creates a second one. */
export function swapEditFields(value: SwapDetails, listingType: string, description: string, tags: string) {
  const result = swapFields(value, listingType);
  if (!result.ok) return result;
  return { ok: true as const, fields: { ...result.fields, description: result.fields.open_to_swaps ? appendSwapTags(description, tags) : description.trim() } };
}

/** Returns database fields, or an error a member can act on. */
/** Swaps are for cars only; any other listing type is saved with swaps off. */
export function swapFields(value: SwapDetails, listingType: string = "car"): { ok: true; fields: { open_to_swaps: boolean; swap_wanted: string | null } } | { ok: false; error: string } {
  const wanted = value.swap_wanted.trim();
  if (!value.open_to_swaps || listingType !== "car") return { ok: true, fields: { open_to_swaps: false, swap_wanted: null } };
  if (wanted.length < 2) return { ok: true, fields: { open_to_swaps: true, swap_wanted: "Open to ideas — show me what you’d swap." } };
  if (wanted.length > MAX_SWAP_WANTED) return { ok: false, error: `Keep swap details under ${MAX_SWAP_WANTED} characters.` };
  return { ok: true, fields: { open_to_swaps: true, swap_wanted: wanted } };
}

const PARTS: [string, RegExp][] = [
  ["Wheels", /\b(wheels?|alloys?|rims?)\b/i],
  ["Tyres", /\b(tyres?|tires?)\b/i],
  ["Coilovers", /\b(coilovers?|coil ?overs?)\b/i],
  ["Suspension", /\b(suspension|springs?|shocks?|dampers?|lowering|bushes)\b/i],
  ["Brakes", /\b(brakes?|calipers?|discs?|rotors?|pads?|big brake kit|bbk)\b/i],
  ["Exhaust", /\b(exhaust|downpipe|decat|cat ?back|back ?box|manifold)\b/i],
  ["Turbo", /\b(turbo|turbocharger|supercharger)\b/i],
  ["Intake", /\b(intake|induction|air filter|cold air)\b/i],
  ["Intercooler", /\b(intercooler|fmic)\b/i],
  ["Engine", /\b(engine|motor|block|cylinder head|pistons?)\b/i],
  ["Gearbox", /\b(gearbox|transmission|clutch|flywheel|diff|differential|lsd)\b/i],
  ["ECU or remap", /\b(ecu|remap|map|tune|stage ?[123])\b/i],
  ["Seats", /\b(seats?|bucket seats?|recaros?)\b/i],
  ["Steering wheel", /\b(steering wheel|quick release)\b/i],
  ["Lights", /\b(lights?|headlights?|tail ?lights?|lamps?|led)\b/i],
  ["Audio", /\b(audio|stereo|speakers?|amp|amplifier|subwoofer|head ?unit)\b/i],
  ["Body kit", /\b(body ?kit|bumper|spoiler|wing|splitter|diffuser|side skirts?)\b/i],
  ["Wrap or paint", /\b(wrap|ppf|paint|respray)\b/i],
  ["Battery", /\b(battery|batteries)\b/i],
  ["Charging cable", /\b(charging cable|type 2 cable|ev cable)\b/i],
  ["Tools", /\b(tools?|jack|axle stands?|torque wrench)\b/i],
];

export function detectParts(text: string | null | undefined): string[] {
  return PARTS.filter(([, pattern]) => pattern.test(text ?? "")).map(([label]) => label);
}

export function compareSwap(offeredText: string, wantedText: string | null | undefined) {
  const offered = detectParts(offeredText);
  const wanted = detectParts(wantedText);
  return {
    offered,
    wanted,
    shared: offered.filter((part) => wanted.includes(part)),
    offeredOnly: offered.filter((part) => !wanted.includes(part)),
    wantedOnly: wanted.filter((part) => !offered.includes(part)),
  };
}