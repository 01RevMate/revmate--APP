import { Link, useRouterState } from "@tanstack/react-router";
import { X } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import {
  closeGuestBanner,
  useGuestBannerClosed,
  useGuestWelcomeDismissed,
} from "@/hooks/useGuestWelcome";
import { safeRedirect } from "@/lib/authRedirect";
import { shouldShowGuestBanner } from "@/lib/guestWelcome";

/** A slim invitation for visitors reading a page without an account, e.g. from a shared link. */
export function GuestBanner() {
  const { user, loading } = useAuth();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const href = useRouterState({ select: (state) => state.location.href });
  const welcomeDismissed = useGuestWelcomeDismissed();
  const bannerClosed = useGuestBannerClosed();

  const show = shouldShowGuestBanner({
    signedIn: !!user,
    authLoading: loading,
    pathname,
    welcomeDismissed,
    bannerClosed,
  });
  if (!show) return null;

  const redirect = pathname === "/" ? undefined : safeRedirect(href);
  const search = redirect ? { redirect } : {};
  return (
    <aside aria-label="Join RevMate" className="border-b border-border bg-muted/60">
      <div className="mx-auto flex max-w-2xl items-center gap-2 py-1.5 pl-4 pr-1.5">
        <p className="min-w-0 flex-1 truncate text-sm text-muted-foreground">
          Browsing as a guest
        </p>
        <Link
          to="/login"
          search={search}
          className="flex min-h-9 shrink-0 items-center rounded-full px-3 text-sm font-semibold hover:bg-accent"
        >
          Log in
        </Link>
        <Link
          to="/signup"
          search={search}
          className="flex min-h-9 shrink-0 items-center rounded-full bg-primary px-4 text-sm font-bold text-primary-foreground hover:bg-primary/90"
        >
          Join
        </Link>
        <button
          type="button"
          onClick={closeGuestBanner}
          aria-label="Hide this message"
          className="flex size-9 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-accent"
        >
          <X className="size-4" />
        </button>
      </div>
    </aside>
  );
}
