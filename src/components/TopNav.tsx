import { isInvitePath } from "@/lib/invitePages";
import { useEffect } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { safeRedirect } from "@/lib/authRedirect";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, UserRound } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { signOutEverywhere, signOutMessage } from "@/lib/signOut";
import { toast } from "sonner";
import { useProfile } from "@/hooks/useProfile";
import { useHideOnScroll } from "@/hooks/useHideOnScroll";
import { fetchGarage } from "@/lib/garage";
import { BrandLogo } from "@/components/BrandLogo";
import { PostingIdentitySwitcher } from "@/components/PostingIdentitySwitcher";
import { NotificationCenter } from "@/components/NotificationCenter";
import { MobileMenu } from "@/components/MobileMenu";
import { TopSearch } from "@/components/TopSearch";

const navLink = "text-sm text-muted-foreground transition-colors hover:text-foreground";
const AUTH_PATHS = new Set(["/login", "/signup", "/forgot-password", "/reset-password"]);

export function TopNav() {
  const hidden = useHideOnScroll();
  // Tell sticky bars lower down the page whether the nav has slid away, so they
  // can move up to fill the gap instead of leaving it open above them.
  useEffect(() => {
    if (hidden) document.documentElement.dataset["navHidden"] = "1";
    else delete document.documentElement.dataset["navHidden"];
    return () => {
      delete document.documentElement.dataset["navHidden"];
    };
  }, [hidden]);
  const { user, loading } = useAuth();
  const { data: profile } = useProfile();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const href = useRouterState({ select: (s) => s.location.href });
  // Signing in from a page brings you back to that page.
  const signInRedirect = pathname === "/" ? undefined : safeRedirect(href);

  const { data: garage } = useQuery({
    queryKey: ["garage", user?.id],
    enabled: !!user,
    queryFn: () => fetchGarage(user!.id),
  });

  async function handleSignOut() {
    const result = await signOutEverywhere(queryClient, { userId: user?.id });
    // Someone else is signed in now: their screen, nothing to say or move.
    if (result.state === "skipped") return;
    const msg = signOutMessage(result);
    // Couldn't confirm (blocked / unknown): say so and stay put.
    if (result.state !== "signed-out") {
      toast.error(msg);
      return;
    }
    if (msg) toast(msg);
    navigate({ to: "/login", replace: true });
  }

  // The auth pages already show their own logo and their own login/signup
  // links — a full bar here would just duplicate both, so swap it for a
  // plain back button instead of the logo/menu/sign-in row.
  // Guests on an invite link see just the invite (src/lib/invitePages.ts).
  if (!user && isInvitePath(pathname)) return null;
  if (AUTH_PATHS.has(pathname)) {
    return (
      <header className="border-b border-border" style={{ paddingTop: "env(safe-area-inset-top)" }}>
        <nav className="flex items-center px-4 py-2 md:px-6 md:py-4">
          <Link
            to="/"
            aria-label="Back to RevMate"
            className={`flex items-center gap-1.5 ${navLink}`}
          >
            <ArrowLeft className="size-4" />
            Back
          </Link>
        </nav>
      </header>
    );
  }

  return (
    <header
      className={`sticky top-0 z-30 border-b border-border bg-background transition-transform duration-300 ease-out md:static md:translate-y-0 ${
        hidden ? "-translate-y-full" : "translate-y-0"
      }`}
      style={{ paddingTop: "env(safe-area-inset-top)" }}
    >
      <nav className="flex flex-wrap items-center gap-3 px-4 py-2 md:px-6 md:py-4">
        <Link to="/" aria-label="RevMate home" className="block">
          <BrandLogo className="h-8 w-auto" />
        </Link>
        {pathname !== "/" && (
          <button
            type="button"
            onClick={() => window.history.back()}
            aria-label="Go back"
            title="Go back"
            className="tap-44 hidden size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground md:flex"
          >
            <ArrowLeft className="size-5" />
          </button>
        )}
        <MobileMenu />
        {/* Buy & Sell has its own search box, so one is enough there. */}
        {pathname !== "/search" && pathname !== "/marketplace" && <TopSearch />}
        {user && profile && (
          <div className="ml-auto flex items-center gap-3">
            <NotificationCenter />
            <PostingIdentitySwitcher
              userId={user.id}
              username={profile.username}
              avatarUrl={profile.avatar_url}
              activeGarageCarId={profile.active_garage_car_id}
              cars={(garage ?? []).filter((car) => car.ownership_status !== "previous")}
              variant="avatar"
              onSignOut={handleSignOut}
            />
          </div>
        )}
        {!user && !loading && (
          <div className="ml-auto flex items-center gap-3">
            <Link
              to="/login"
              search={signInRedirect ? { redirect: signInRedirect } : {}}
              aria-label="Sign in"
              title="Sign in"
              className="tap-44 flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <UserRound className="size-5" />
            </Link>
          </div>
        )}
      </nav>
    </header>
  );
}
