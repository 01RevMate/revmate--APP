import { looseDb } from "@/lib/looseDb";
import { detectInAppBrowser } from "@/lib/inAppBrowser";
import { recordLinkVisit, sharedLinkTarget } from "@/lib/contentStats";

// Where a visitor came from (a TikTok post, an ad…), so we can see which
// campaigns work. Kept in memory only (nothing stored on the device) and
// sent with the sign-up form if they join. Campaign visits are counted in
// the database with no personal data at all.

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

/** "/sell-free" → "sell-free", "/" → "home", "/ev-chargers/community" → "ev-chargers". */
export function pathCampaign(pathname: string): string {
  const first = pathname.split("/").filter(Boolean)[0] ?? "home";
  return clean(first) ?? "home";
}

/** Reads ?utm_… from the first page someone opens. Call once on load. */
export function captureAttribution() {
  if (current || typeof window === "undefined") return;
  const url = new URL(window.location.href);
  const p = url.searchParams;
  const goCampaign = /^\/go\/([a-z0-9_-]{1,40})\/?$/.exec(url.pathname)?.[1] ?? null;
  // Short share links from Admin → Promote: /sell-free?via=fb
  const via = VIA_SOURCES[p.get("via") ?? ""] ?? null;
  const pageCampaign = via ? pathCampaign(url.pathname) : null;
  current = {
    campaign: clean(p.get("utm_campaign")) ?? goCampaign ?? pageCampaign,
    source: clean(p.get("utm_source")) ?? via ?? (p.has("ttclid") ? "tiktok" : referrerSource()),
    medium: clean(p.get("utm_medium")) ?? (p.has("ttclid") ? "paid" : null),
    landing: url.pathname.slice(0, 100),
  };
  if (current.campaign) countVisit(current.campaign, current.source);
  // A shared post or advert link: count it for that member's own stats.
  const shared = via ? sharedLinkTarget(url.pathname) : null;
  if (shared && !isStaffDevice()) recordLinkVisit(shared.kind, shared.id);
}

export function getAttribution(): Attribution | null {
  return current;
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

export function isStaffDevice(): boolean {
  try {
    return localStorage.getItem(STAFF_DEVICE_KEY) === "1";
  } catch {
    return false;
  }
}

/** Counts a campaign visit (once per page load per campaign). */
export function countVisit(campaign: string, source: string | null) {
  if (typeof window !== "undefined" && isStaffDevice()) return;
  const key = `${campaign}:${source}`;
  if (counted.has(key)) return;
  counted.add(key);
  // Supabase only sends the request once something waits on it.
  void looseDb
    .rpc("record_campaign_visit", { p_campaign: campaign, p_source: source ?? "direct" })
    .then(() => undefined);
}
