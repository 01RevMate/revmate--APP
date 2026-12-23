import { isInvitePath } from "@/lib/invitePages";
// People without an account get a friendly welcome on Home instead of being
// dropped into the tools, and a slim "you're a guest" banner on shared links.
// The rules live here, free of React, so they can be tested on their own.

export const GUEST_WELCOME_SEEN_KEY = "revmate:guestWelcomeSeen";
export const KNOWN_MEMBER_KEY = "revmate:knownMember";
export const GUEST_BANNER_CLOSED_KEY = "revmate:guestBannerClosed";

/** Home shows the welcome to visitors who haven't chosen "Continue as guest" yet. */
export function shouldShowGuestWelcome({
  signedIn,
  dismissed,
  hasViewParam,
}: {
  signedIn: boolean;
  dismissed: boolean;
  /** A link that names a Home view (e.g. ?view=community) opens that view. */
  hasViewParam: boolean;
}): boolean {
  return !signedIn && !dismissed && !hasViewParam;
}

const NO_BANNER = /^\/(login|signup|forgot-password|reset-password)(\/|$)|^\/legal\//;

/** The guest banner sits on pages a visitor can read, never over the welcome or sign-in pages. */
export function shouldShowGuestBanner({
  signedIn,
  authLoading,
  pathname,
  welcomeDismissed,
  bannerClosed,
}: {
  signedIn: boolean;
  authLoading: boolean;
  pathname: string;
  welcomeDismissed: boolean;
  bannerClosed: boolean;
}): boolean {
  if (signedIn || authLoading || bannerClosed) return false;
  if (NO_BANNER.test(pathname) || isInvitePath(pathname)) return false;
  // On Home the welcome itself does the inviting until it's been dismissed.
  if (pathname === "/" && !welcomeDismissed) return false;
  return true;
}

// Runs before the first paint. Members and returning guests are marked so the
// server-rendered welcome (there for new visitors and search engines) stays
// invisible for them instead of flashing before the app loads.
export const GUEST_BOOT_SCRIPT = `(function(){try{var s=localStorage,k=false;if(s.getItem("${GUEST_WELCOME_SEEN_KEY}")||s.getItem("${KNOWN_MEMBER_KEY}"))k=true;else for(var i=0;i<s.length;i++){if(/^sb-.*-auth-token$/.test(s.key(i)||"")){k=true;break;}}if(k)document.documentElement.setAttribute("data-rm-known","1");}catch(e){}})();`;
