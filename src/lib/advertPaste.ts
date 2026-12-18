// Reads an advert the member already wrote somewhere else (a Facebook post,
// a group listing) and pulls out what the sell form needs. Pure and local:
// nothing is sent anywhere, and the member checks every field before posting.

export type PastedAdvert = {
  headline: string | null;
  price: number | null;
  mileage: number | null;
  fuel_type: string | null;
  transmission: string | null;
  description: string;
  /** Phone numbers and emails taken out so buyers message through RevMate. */
  removedContacts: number;
};

const HEADLINE_MAX = 80;

function toNumber(raw: string | undefined, suffix: string | undefined): number | null {
  if (!raw) return null;
  const n = Number(raw.replace(/,/g, ""));
  if (!Number.isFinite(n)) return null;
  return suffix && /k/i.test(suffix) ? Math.round(n * 1000) : Math.round(n);
}

export function findPrice(text: string): number | null {
  const ok = (n: number | null) => n != null && n >= 1 && n <= 10_000_000;
  const amount = String.raw`(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*(k)?`;
  // An explicit "Price: 4500" or "4,500 ono" wins.
  for (const p of [
    new RegExp(String.raw`\bprice[:\s-]*£?\s*${amount}\b`, "i"),
    new RegExp(String.raw`£?\s*${amount}\s*(?:ono|ovno|o\.n\.o)\b`, "i"),
  ]) {
    const m = text.match(p);
    const value = m ? toNumber(m[1], m[2]) : null;
    if (ok(value)) return value;
  }
  // Otherwise the biggest £ amount, so "£180 road tax" doesn't beat the price.
  let best: number | null = null;
  for (const m of text.matchAll(new RegExp(String.raw`£\s*${amount}\b`, "gi"))) {
    const value = toNumber(m[1], m[2]);
    if (ok(value) && (best == null || value! > best)) best = value;
  }
  return best;
}

export function findMileage(text: string): number | null {
  // "85k miles", "85,000 miles", "mileage: 85000", "85k mileage"
  const patterns = [
    /\b(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*(k)?\s*(?:miles|mi|mileage)\b/i,
    /\bmileage[:\s-]*(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*(k)?\b/i,
  ];
  for (const p of patterns) {
    const m = text.match(p);
    if (!m) continue;
    const value = toNumber(m[1], m[2]);
    if (value != null && value >= 0 && value <= 1_000_000) return value;
  }
  return null;
}

export function findFuel(text: string): string | null {
  const t = text.toLowerCase();
  if (/\bplug[- ]?in hybrid\b|\bphev\b/.test(t)) return "plug_in_hybrid";
  if (/\bhybrid\b/.test(t)) return "hybrid";
  if (/\b(?:fully electric|electric car|\bev\b|bev)\b/.test(t)) return "electric";
  if (/\bdiesel\b|\btdi\b|\bcdti\b|\bhdi\b|\bd4d\b/.test(t)) return "diesel";
  if (/\blpg\b/.test(t)) return "lpg";
  if (/\bpetrol\b/.test(t)) return "petrol";
  return null;
}

export function findTransmission(text: string): string | null {
  const t = text.toLowerCase();
  if (/\b(?:dsg|dct|dual[- ]clutch|pdk)\b/.test(t)) return "dct";
  if (/\bcvt\b/.test(t)) return "cvt";
  if (/\b(?:automatic|auto gearbox|auto box|tiptronic)\b/.test(t)) return "automatic";
  if (/\bmanual\b|\b[56][- ]?speed manual\b/.test(t)) return "manual";
  return null;
}

/** Takes out UK phone numbers and email addresses. */
export function stripContacts(text: string): { text: string; removed: number } {
  let removed = 0;
  const out = text
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, () => {
      removed++;
      return "";
    })
    .replace(/(?:\+44\s?7|\b07)(?:[\s-]?\d){9}\b/g, () => {
      removed++;
      return "";
    })
    .replace(/(?:\+44\s?|\b0)[12](?:[\s-]?\d){8,9}\b/g, () => {
      removed++;
      return "";
    })
    // Drop lines left with only "Call", "Text me on" and the like.
    .split("\n")
    .filter(
      (line) =>
        !/^[\s:.,!-]*(?:(?:call|text|ring|phone|whatsapp|wa|message|msg|contact|email|me|or|on|at|tel|mob|mobile|number)[\s:.,!-]*)+$/i.test(
          line,
        ),
    )
    .join("\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return { text: out, removed };
}

function firstLine(text: string): string | null {
  const line = text
    .split("\n")
    .map((l) => l.trim())
    .find((l) => l.length > 0);
  if (!line) return null;
  return line.length > HEADLINE_MAX ? `${line.slice(0, HEADLINE_MAX - 1).trimEnd()}…` : line;
}

export function parsePastedAdvert(raw: string): PastedAdvert {
  const { text, removed } = stripContacts(raw.replace(/\r\n?/g, "\n"));
  return {
    headline: firstLine(text),
    price: findPrice(text),
    mileage: findMileage(text),
    fuel_type: findFuel(text),
    transmission: findTransmission(text),
    description: text,
    removedContacts: removed,
  };
}

const URL_RE = /\b(?:https?:\/\/|www\.)\S+|\b(?:m\.)?(?:facebook|fb)\.(?:com|me|watch)\/\S*/gi;

/**
 * True when what was pasted is just a link (e.g. a Facebook Marketplace URL)
 * with no advert text. RevMate never opens those links, so the member is
 * asked to paste the words instead.
 */
export function isLinkOnly(raw: string): boolean {
  const text = raw.trim();
  if (!text) return false;
  if (!URL_RE.test(text)) return false;
  URL_RE.lastIndex = 0;
  const rest = text.replace(URL_RE, " ").replace(/[^A-Za-z0-9£]+/g, "");
  URL_RE.lastIndex = 0;
  return rest.length < 8;
}
