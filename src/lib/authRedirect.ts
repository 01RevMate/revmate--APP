import { withoutTracking } from "@/lib/campaignLabel";

// Where to send someone after they log in or sign up — only ever an internal
// RevMate path, so a crafted link can't bounce people to another site.
export function safeRedirect(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return undefined;
  if (/^\/(login|signup)(\/|\?|$)/.test(value)) return undefined;
  // Come back to the same page and filters, but without ?via=/utm tags, so the
  // return after sign-up (e.g. an email link opening a new tab) isn't counted
  // as another campaign visit.
  return withoutTracking(value);
}

export function currentPath(): string {
  if (typeof window === "undefined") return "/";
  return window.location.pathname + window.location.search;
}
