import { looseDb } from "@/lib/looseDb";
import { detectInAppBrowser } from "@/lib/inAppBrowser";
import { recordLinkVisit, sharedLinkTarget } from "@/lib/contentStats";
import { isAppInstalled } from "@/lib/pwaInstall";
import { linkCampaign } from "@/lib/campaignLabel";

// Where a visitor came from (a TikTok post, an ad…), so we can see which
// campaigns work. Kept in memory and sent with the sign-up form if they join.
// It only outlives the page in two cases:
//  - during a Google sign-in hop (this tab only), so Google sign-ups are
//    credited too (saved with save_my_signup_source, 0102);
//  - for 7 days on this device, but only if they said yes to ad cookies.
// Campaign visits are counted in the database with no personal data at all.

export type Attribution = {
  campaign: string | null;
  source: string | null;
  medium: string | null;
  landing: string;
};

let current: Attribution | null = null;
const counted = new Set<string>();

const clean = (v: string | null) => {
  const s = v?.trim().toLowerCase() ?? "";
  return /^[a-z0-9_.-]{1,40}$/.test(s) ? s : null;
};

function referrerSource(): string | null {
  const app = detectInAppBrowser();
  if (app) return app;
  try {
    const host = new URL(document.referrer).hostname.replace(/^www\./, "");
    if (!host || host === window.location.hostname) return null;
    // Coming back from Google sign-in isn't a visit from Google search.
    if (host.startsWith("accounts.google.")) return null;
    if (host.includes("tiktok")) return "tiktok";
    if (host.includes("instagram")) return "instagram";
    if (host.includes("facebook")) return "facebook";
    if (host.includes("google")) return "google";
    return clean(host.split(".").slice(-2, -1)[0] ?? null);
  } catch {
    return null;
  }
}

/** Short ?via= codes used on shared links, and the source each one means. */
export const VIA_SOURCES: Record<string, string> = {
  fb: "facebook",
  wa: "whatsapp",
  ig: "instagram",
  tt: "tiktok",
  qr: "inperson",
  x: "other",
  sh: "member-share",
};

export { pathCampaign } from "@/lib/campaignLabel";

// ---- Home Screen app opening on a campaign page ----
// iPhone sometimes reopens the Home Screen app on the last page, or the icon
// was saved while on a TikTok/campaign page. Those pages are for new
// visitors, so the app goes to the feed instead (only on that first page).
const firstPath = typeof window !== "undefined" ? window.location.pathname : null;
let launchChecked = false;
let skippedLanding = false;

/** True once, if the installed app has just opened on this campaign page. */
export function skipLandingInInstalledApp(pathname: string): boolean {
  if (launchChecked) return false;
  launchChecked = true;
  skippedLanding = pathname === firstPath && isAppInstalled();
  return skippedLanding;
}

/** Reads ?utm_… from the first page someone opens. Call once on load. */
export function captureAttribution() {
  if (current || typeof window === "undefined") return;
  if (skippedLanding || (isAppInstalled() && /^\/go\//.test(window.location.pathname))) {
    // Not a real campaign visit, so don't count it.
    current = { campaign: null, source: null, medium: null, landing: "/" };
    return;
  }
  const url = new URL(window.location.href);
  const p = url.searchParams;
  const goCampaign =
    /^\/go\/([a-z0-9_-]{1,40})\/?$/.exec(url.pathname)?.[1] ??
    // Challenge links (/c/stancesunday) count like /go pages, as ch-<tag>.
    (/^\/c\/[a-z][a-z0-9_]{1,39}\/?$/.test(url.pathname)
      ? linkCampaign(url.pathname.replace(/\/$/, ""), p)
      : null);
  // /go/swap and /go/sell hand straight over to /swap-free and /sell-free,
  // which count the visit themselves: counting here too would double it.
  const handsOver = goCampaign === "swap" || goCampaign === "sell";
  // Short share links from Admin → Promote: /sell-free?via=fb
  const via = VIA_SOURCES[p.get("via") ?? ""] ?? null;
  // Browse links and single adverts get their own names (src/lib/campaignLabel.ts).
  const pageCampaign = via ? linkCampaign(url.pathname, p) : null;
  const fromUrl: Attribution = {
    campaign: clean(p.get("utm_campaign")) ?? goCampaign ?? pageCampaign,
    source: clean(p.get("utm_source")) ?? via ?? (p.has("ttclid") ? "tiktok" : referrerSource()),
    medium: clean(p.get("utm_medium")) ?? (p.has("ttclid") ? "paid" : null),
    landing: url.pathname.slice(0, 100),
  };
  // A campaign link always wins; otherwise use what we remembered, if anything.
  const handoff = takeHandoff();
  const remembered = fromUrl.campaign ? null : (handoff ?? readRemembered());
  current = remembered ?? fromUrl;
  // ?cont=1: the same visitor carrying on in another browser (copied from the
  // TikTok/Instagram browser into Safari). Keep the campaign, don't count again.
  const carriedOn = p.get("cont") === "1";
  if (fromUrl.campaign && !carriedOn && !handsOver) countVisit(fromUrl.campaign, fromUrl.source);
  if (current.campaign || current.source) rememberIfAllowed(current);
  // A shared post or advert link: count it for that member's own stats.
  const shared = via && !carriedOn ? sharedLinkTarget(url.pathname) : null;
  if (shared && !isStaffDevice()) recordLinkVisit(shared.kind, shared.id);
}

export function getAttribution(): Attribution | null {
  return current;
}

// ---- Remembering it across a sign-in hop or (with ad cookies) a few days ----

const HANDOFF_KEY = "revmate:campaign-handoff";
export const REMEMBER_KEY = "revmate:campaign";
const REMEMBER_DAYS = 7;

/** Parses a stored attribution, keeping only safe values. */
export function parseStoredAttribution(raw: string | null, now = Date.now()): Attribution | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as { a?: Partial<Attribution>; t?: number };
    if (typeof v.t !== "number" || now - v.t > REMEMBER_DAYS * 86400000 || v.t > now + 60000)
      return null;
    const a = v.a ?? {};
    const out: Attribution = {
      campaign: clean(a.campaign ?? null),
      source: clean(a.source ?? null),
      medium: clean(a.medium ?? null),
      landing:
        typeof a.landing === "string" && /^\/[A-Za-z0-9/_.-]{0,99}$/.test(a.landing)
          ? a.landing
          : "/",
    };
    return out.campaign || out.source ? out : null;
  } catch {
    return null;
  }
}

const stamp = (a: Attribution) => JSON.stringify({ a, t: Date.now() });

function takeHandoff(): Attribution | null {
  try {
    const raw = sessionStorage.getItem(HANDOFF_KEY);
    sessionStorage.removeItem(HANDOFF_KEY);
    return parseStoredAttribution(raw);
  } catch {
    return null;
  }
}

function adsAllowed() {
  try {
    return localStorage.getItem("revmate:ads-consent") === "yes";
  } catch {
    return false;
  }
}

function readRemembered(): Attribution | null {
  if (!adsAllowed()) return null;
  try {
    return parseStoredAttribution(localStorage.getItem(REMEMBER_KEY));
  } catch {
    return null;
  }
}

function rememberIfAllowed(a: Attribution) {
  if (!adsAllowed()) return;
  try {
    // A new campaign link replaces the old one; a plain visit never does.
    if (!a.campaign && parseStoredAttribution(localStorage.getItem(REMEMBER_KEY))) return;
    localStorage.setItem(REMEMBER_KEY, stamp(a));
  } catch {
    // Storage blocked: memory only.
  }
}

/** Before going off to Google sign-in: keep where they came from for this tab. */
export function keepAttributionForSignIn() {
  if (!current || !(current.campaign || current.source)) return;
  try {
    sessionStorage.setItem(HANDOFF_KEY, stamp(current));
  } catch {
    // Storage blocked: the Google sign-up just won't be credited.
  }
}

/** Adds the campaign to a link they'll open in another browser (e.g. Safari). */
export function withAttribution(href: string): string {
  if (!current?.campaign) return href;
  try {
    const url = new URL(href);
    if (url.searchParams.has("utm_campaign")) return href;
    url.searchParams.set("utm_campaign", current.campaign);
    if (current.source) url.searchParams.set("utm_source", current.source);
    if (current.medium) url.searchParams.set("utm_medium", current.medium);
    // Already counted in the first browser: the next one only keeps the campaign.
    url.searchParams.set("cont", "1");
    url.searchParams.delete("via");
    return url.toString();
  } catch {
    return href;
  }
}

/**
 * For someone who signed up with Google (no sign-up form): saves where they
 * came from once, if their account is brand new. The server ignores it
 * otherwise, and ignores repeats.
 */
export async function saveSignupSourceIfNew(accountCreatedAt: string | null | undefined) {
  const a = current;
  if (!a || !(a.campaign || a.source) || !accountCreatedAt) return;
  if (Date.now() - new Date(accountCreatedAt).getTime() > 2 * 86400000) return;
  await looseDb.rpc("save_my_signup_source", {
    p_campaign: a.campaign,
    p_source: a.source,
    p_medium: a.medium,
    p_landing: a.landing,
  });
}

// Phones an admin has signed in on are marked so the owner's own testing
// doesn't fill the Marketing numbers. Stays on that device only.
const STAFF_DEVICE_KEY = "revmate:staffDevice";

export function markStaffDevice() {
  try {
    localStorage.setItem(STAFF_DEVICE_KEY, "1");
  } catch {
    // Private mode or storage blocked: visits just keep counting.
  }
}

/** Sources that are you testing (e.g. opening the app from the Lovable editor), never real visitors. */
export const TEST_SOURCES = new Set(["lovable", "lovableproject", "gptengineer"]);

/**
 * True for the Lovable editor preview, or a visit that came from it. These are
 * you testing, so they're not counted in Analytics.
 */
export function isTestVisit(): boolean {
  if (typeof window === "undefined") return false;
  const host = window.location.hostname;
  if (/(^|\.)lovableproject\.com$|^id-preview--|^preview--/.test(host)) return true;
  return TEST_SOURCES.has(getAttribution()?.source ?? "");
}

export function isStaffDevice(): boolean {
  try {
    return localStorage.getItem(STAFF_DEVICE_KEY) === "1";
  } catch {
    return false;
  }
}

// Refreshing the page (or coming back to it in the same tab) is the same
// visit, so each campaign is counted once per tab. Only "campaign:source"
// names are kept, for this tab only, and they go when the tab closes.
const TAB_COUNTED_KEY = "revmate:counted";

function countedInThisTab(key: string): boolean {
  try {
    const list = JSON.parse(sessionStorage.getItem(TAB_COUNTED_KEY) ?? "[]") as unknown;
    const keys = Array.isArray(list) ? list.filter((k): k is string => typeof k === "string") : [];
    if (keys.includes(key)) return true;
    sessionStorage.setItem(TAB_COUNTED_KEY, JSON.stringify([...keys, key].slice(-20)));
    return false;
  } catch {
    return false;
  }
}

/** Counts a campaign visit (once per tab per campaign and source). */
export function countVisit(campaign: string, source: string | null) {
  if (typeof window !== "undefined" && (isStaffDevice() || isTestVisit())) return;
  // Same key whether the source is missing or "direct", so one visit counts once.
  const key = `${campaign}:${source ?? "direct"}`;
  if (counted.has(key) || countedInThisTab(key)) return;
  counted.add(key);
  // Supabase only sends the request once something waits on it.
  void looseDb
    .rpc("record_campaign_visit", { p_campaign: campaign, p_source: source ?? "direct" })
    .then(() => undefined);
}
