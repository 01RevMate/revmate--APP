import { looseDb } from "@/lib/looseDb";
import { getAttribution, isStaffDevice, isTestVisit } from "@/lib/attribution";

// In-house page counts for Admin → Analytics (0106, 0108).
// Each open tab gets a random id kept in sessionStorage for that tab only, so
// a refresh is still the same visit (never counted twice). It goes when the
// tab closes; nothing is kept on the device, and no user id, IP or device
// details are sent. Bots, the Lovable editor and admin devices aren't counted. Only the page area (e.g. "swaps"), where the visit came
// from (tiktok, facebook…) and whether someone is signed in are counted.

/** The part of the app a path belongs to. Short, fixed names only. */
export function pageArea(pathname: string): string {
  const p = pathname.toLowerCase().replace(/\/+$/, "") || "/";
  if (p === "/") return "home";
  const [first = "", second] = p.slice(1).split("/");
  switch (first) {
    case "admin":
      return "admin";
    case "marketplace":
      return second ? "listing" : "marketplace";
    case "swaps":
    case "swap":
    case "swap-free":
      return "swaps";
    case "sell":
    case "sell-free":
      return "sell";
    case "garage":
    case "cars":
      return "garage";
    case "messages":
      return "messages";
    case "u":
      return "profile";
    case "posts":
      return "post";
    case "groups":
      return "groups";
    case "issues":
    case "diagnose":
    case "ask":
      return "fix-a-problem";
    case "tech":
      return "tech";
    case "ev-chargers":
    case "ev-help":
      return "ev";
    case "go":
      return "landing";
    case "c":
    case "tags":
      return "challenge";
    case "i":
    case "invite":
      return "invite";
    case "signup":
    case "login":
    case "forgot-password":
    case "reset-password":
      return "sign-in";
    case "businesses":
    case "shops":
    case "shop":
    case "store":
    case "deals":
    case "products":
      return "shops";
    case "meets":
      return "meets";
    case "battles":
    case "leaderboard":
    case "revs":
      return "games";
    case "fuel-prices":
      return "fuel";
    case "search":
      return "search";
    case "settings":
      return "settings";
    case "legal":
      return "legal";
    default:
      return "other";
  }
}

let tab: string | null = null;
let lastArea: string | null = null;
let timer: ReturnType<typeof setInterval> | null = null;

function newTabId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  // Older browsers: a random v4-style id.
  return "xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx".replace(/x/g, () =>
    Math.floor(Math.random() * 16).toString(16),
  );
}

const TAB_KEY = "revmate:tab";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** This tab's visit id: the same after a refresh, new in a new tab. */
function tabId(): string {
  if (tab) return tab;
  try {
    const saved = sessionStorage.getItem(TAB_KEY);
    if (saved && UUID.test(saved)) return (tab = saved);
  } catch {
    // Storage blocked: a fresh id for this page load.
  }
  tab = newTabId();
  try {
    sessionStorage.setItem(TAB_KEY, tab);
  } catch {
    // Not saved; fine.
  }
  return tab;
}

/** Search engines and test robots run pages too; they aren't people. */
export function isBot(ua: string, webdriver: boolean): boolean {
  return (
    webdriver ||
    // "bot/" and a whole-word "bot", so phones like the Cubot still count.
    /bot\/|\bbot\b|crawl|spider|slurp|headlesschrome|lighthouse|pagespeed|bingpreview/i.test(ua)
  );
}

function notCounted(): boolean {
  return (
    typeof window === "undefined" ||
    isStaffDevice() ||
    isTestVisit() ||
    isBot(navigator.userAgent ?? "", navigator.webdriver === true)
  );
}

/**
 * A guest made an account in this tab: notes how long it took and how many
 * pages they saw first (0108). Counted once per tab; safe to call twice.
 */
export function markJoined() {
  if (notCounted()) return;
  let id = tab;
  if (!id) {
    try {
      id = sessionStorage.getItem(TAB_KEY);
    } catch {
      id = null;
    }
  }
  if (!id || !UUID.test(id)) return;
  void looseDb.rpc("mark_tab_joined", { p_tab: id }).then(() => undefined);
}

function send(area: string, newPage: boolean) {
  if (!tab) return;
  void looseDb
    .rpc("record_page_view", {
      p_tab: tab,
      p_area: area,
      p_source: getAttribution()?.source ?? "direct",
      p_new_page: newPage,
    })
    .then(() => undefined);
}

/** Counts a page view. Call on every route change. */
export function trackPage(pathname: string) {
  if (notCounted()) return;
  const area = pageArea(pathname);
  if (area === "admin") return;
  tabId();
  lastArea = area;
  send(area, true);
  // A heartbeat once a minute while the tab is on screen, for "live now"
  // and time spent. It stops while the tab is hidden.
  timer ??= setInterval(() => {
    if (document.visibilityState === "visible" && lastArea && !notCounted()) {
      send(lastArea, false);
    }
  }, 60_000);
}
