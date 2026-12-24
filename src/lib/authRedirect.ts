import { withoutTracking } from "@/lib/campaignLabel";
import { safeAppPath } from "@/lib/notificationLinks";

// Where to send someone after they log in or sign up — only ever an internal
// RevMate path, so a crafted link can't bounce people to another site.
export function safeRedirect(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  // Same parser as notification links: no control characters, tabs,
  // backslashes or encoded slashes, and it must stay on RevMate.
  const path = safeAppPath(value);
  if (!path || !value.startsWith("/")) return undefined;
  if (/^\/(login|signup)(\/|\?|$)/.test(path)) return undefined;
  // Come back to the same page and filters, but without ?via=/utm tags, so the
  // return after sign-up (e.g. an email link opening a new tab) isn't counted
  // as another campaign visit.
  return withoutTracking(path);
}

export function currentPath(): string {
  if (typeof window === "undefined") return "/";
  return window.location.pathname + window.location.search;
}
