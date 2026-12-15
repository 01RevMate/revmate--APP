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
      <div className="mx-auto grid max-w-2xl grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-3 py-2">
        <div className="min-w-0">
          <p className="text-sm">
            <span className="font-semibold">You're viewing RevMate as a guest.</span>{" "}
            <span className="text-muted-foreground">Join free to like, comment and message.</span>
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Link
              to="/signup"
              search={search}
              className="flex min-h-9 items-center rounded-full bg-primary px-4 text-sm font-bold text-primary-foreground hover:bg-primary/90"
            >
              Join free
            </Link>
            <Link
              to="/login"
              search={search}
              className="flex min-h-9 items-center rounded-full border border-input bg-background px-4 text-sm font-semibold hover:bg-accent"
            >
              Log in
            </Link>
          </div>
        </div>
        <button
          type="button"
          onClick={closeGuestBanner}
          aria-label="Hide this message"
          className="flex size-9 shrink-0 items-center justify-center self-start rounded-full text-muted-foreground hover:bg-accent"
        >
          <X className="size-4" />
        </button>
      </div>
    </aside>
  );
}
