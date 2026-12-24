import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { Toaster } from "@/components/ui/sonner";
import { THEME_BOOT_SCRIPT, ThemeWatcher } from "@/lib/theme";
import { captureAttribution, markStaffDevice } from "@/lib/attribution";
import { trackPage } from "@/lib/siteAnalytics";
import { useProfile } from "@/hooks/useProfile";
import { AdsConsent } from "@/components/AdsConsent";
import { TooltipProvider } from "@/components/ui/tooltip";
import { TopNav } from "@/components/TopNav";
import { BottomNav } from "@/components/BottomNav";
import { AuthProvider } from "@/hooks/useAuth";
import { AuthModalProvider } from "@/hooks/useAuthModal";
import { AuthPromptModal } from "@/components/AuthPromptModal";
import { InstallAppPrompt } from "@/components/InstallAppPrompt";
import { DeferDuringBusinessSetup } from "@/components/DeferDuringBusinessSetup";
import { PushNotificationPrompt } from "@/components/PushNotificationPrompt";
import { SplashScreen } from "@/components/SplashScreen";
import { AuthGate } from "@/components/AuthGate";
import { GUEST_BOOT_SCRIPT } from "@/lib/guestWelcome";
import { EngagementPulse } from "@/components/EngagementPulse";
import { OnboardingDialog } from "@/components/OnboardingDialog";
import { ConsentGate } from "@/components/ConsentGate";
import { AfterGoogleSignIn } from "@/components/AfterGoogleSignIn";
import { ClaimInvite } from "@/components/ClaimInvite";
import { AnnouncementPopup } from "@/components/AnnouncementPopup";
import { supabase } from "@/integrations/supabase/client";
import { retryPendingPushRemoval } from "@/lib/signOut";
import { absoluteUrl, DEFAULT_DESCRIPTION, seo, SITE_NAME, SITE_TAGLINE } from "@/lib/seo";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => {
    const defaults = seo({
      title: `${SITE_NAME} — ${SITE_TAGLINE}`,
      description: DEFAULT_DESCRIPTION,
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "Organization",
          name: SITE_NAME,
          url: absoluteUrl("/"),
          logo: absoluteUrl("/icon-512.png"),
        },
        {
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: SITE_NAME,
          url: absoluteUrl("/"),
          inLanguage: "en-GB",
        },
      ],
    });
    return {
      meta: [
        { charSet: "utf-8" },
        { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
        ...defaults.meta,
        { name: "author", content: SITE_NAME },
        { name: "format-detection", content: "telephone=no" },
        // Google Search Console ownership check.
        {
          name: "google-site-verification",
          content: "RgZaCsnTFO6nNsfcrgdwD8W3zQ3CRUEIjYancbq4n8Q",
        },
        // Home-screen install: full-screen app view with the RevMate icon.
        { name: "theme-color", content: "#000000" },
        { name: "mobile-web-app-capable", content: "yes" },
        { name: "apple-mobile-web-app-capable", content: "yes" },
        { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
        { name: "apple-mobile-web-app-title", content: SITE_NAME },
      ],
      scripts: defaults.scripts,
      links: [
        {
          rel: "stylesheet",
          href: appCss,
        },
        // Search engines and older browsers look for /favicon.ico at the site
        // root first, so it ships alongside the PNGs at several sizes.
        {
          rel: "icon",
          href: "/favicon.ico",
          type: "image/x-icon",
          sizes: "16x16 24x24 32x32 48x48 64x64",
        },
        { rel: "icon", href: "/favicon-32.png", type: "image/png", sizes: "32x32" },
        { rel: "icon", href: "/favicon-48.png", type: "image/png", sizes: "48x48" },
        { rel: "icon", href: "/favicon.png", type: "image/png" },
        { rel: "icon", href: "/icon-192.png", type: "image/png", sizes: "192x192" },
        { rel: "manifest", href: "/manifest.webmanifest" },
        { rel: "apple-touch-icon", href: "/apple-touch-icon.png", sizes: "180x180" },
      ],
    };
  },
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

// The sandbox dev server renders SSR HTML without Vite's index.html transform,
// so React Refresh's preamble never lands in the document. App chunks then throw
// "can't detect preamble" at import time and the page never hydrates. This
// dev-only shim installs the globals the chunks check for, then hands over to
// the real refresh runtime so hot updates still work.
const REFRESH_PREAMBLE = `(function(){
  window.$RefreshReg$ = window.$RefreshReg$ || function(){};
  window.$RefreshSig$ = window.$RefreshSig$ || function(){ return function(t){ return t; }; };
  window.__vite_plugin_react_preamble_installed__ = true;
  try {
    import("/@react-refresh").then(function(m){
      var r = m && m.default ? m.default : m;
      if (r && typeof r.injectIntoGlobalHook === "function") r.injectIntoGlobalHook(window);
    }).catch(function(){});
  } catch (e) {}
})();`;

function RootShell({ children }: { children: ReactNode }) {
  return (
    // The theme script sets the "dark" class before React loads, so the
    // server's markup and the browser's can differ on that one attribute. The
    // guest script likewise marks known members and returning guests.
    <html lang="en-GB" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: GUEST_BOOT_SCRIPT }} />
        {import.meta.env.DEV && <script dangerouslySetInnerHTML={{ __html: REFRESH_PREAMBLE }} />}
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

/** Once an admin signs in on a phone, that phone stops adding to the Marketing visit counts. */
function StaffDeviceMarker() {
  const { isAdmin } = useProfile();
  useEffect(() => {
    if (isAdmin) markStaffDevice();
  }, [isAdmin]);
  return null;
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();

  // Which TikTok post or ad (if any) brought this visitor here.
  useEffect(() => captureAttribution(), []);
  // Anonymous page counts for Admin → Analytics (after the source is known).
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  useEffect(() => trackPage(pathname), [pathname]);

  useEffect(() => {
    // Whoever was signed in before: a sign-out (here, another tab, an ended
    // login) or a different account drops every cached page from memory, so
    // nothing of theirs can show for the next person. Cancelling first means
    // requests still in flight can't write their answers back afterwards.
    let lastUser: string | null | undefined;
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      const uid = session?.user?.id ?? null;
      const changed = lastUser !== undefined && uid !== lastUser;
      lastUser = uid;
      if (event === "INITIAL_SESSION") {
        void retryPendingPushRemoval(uid);
        return;
      }
      if (changed) {
        void queryClient.cancelQueries().then(() => queryClient.clear());
      }
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      router.invalidate();
      if (event !== "SIGNED_OUT" && !changed) queryClient.invalidateQueries();
    });
    return () => data.subscription.unsubscribe();
  }, [router, queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <AuthModalProvider>
          <TooltipProvider>
            <div className="min-h-screen bg-background pb-16 md:pb-0">
              <TopNav />
              <DeferDuringBusinessSetup>
                <PushNotificationPrompt />
              </DeferDuringBusinessSetup>
              {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
              <AuthGate>
                <Outlet />
              </AuthGate>
            </div>
            <BottomNav />
            <Toaster />
            <DeferDuringBusinessSetup>
              <InstallAppPrompt />
            </DeferDuringBusinessSetup>
            <ThemeWatcher />
            <StaffDeviceMarker />
            <AuthPromptModal />
            <DeferDuringBusinessSetup>
              <EngagementPulse />
              <OnboardingDialog />
            </DeferDuringBusinessSetup>
            <ConsentGate />
            <AfterGoogleSignIn />
            <ClaimInvite />
            <AdsConsent />
            <DeferDuringBusinessSetup>
              <AnnouncementPopup />
            </DeferDuringBusinessSetup>
            <SplashScreen />
          </TooltipProvider>
        </AuthModalProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
