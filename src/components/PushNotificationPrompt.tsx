import { useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { X, BellRing, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useProfile } from "@/hooks/useProfile";
import { usePushFeature } from "@/lib/features";
import {
  enablePush,
  isPushEnabledOnThisDevice,
  isPushSupported,
  needsHomeScreenInstall,
} from "@/lib/push";
import { pushPromptDismissalKey, shouldOfferPush } from "@/lib/pushPrompt";
import { openInstallPrompt } from "@/components/InstallAppPrompt";

/** An optional, device-specific invitation; never asks browser permission on load. */
export function PushNotificationPrompt() {
  const { user } = useAuth();
  const { data: profile } = useProfile();
  const available = usePushFeature();
  const [visibleFor, setVisibleFor] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Only on the home and messages screens, so it doesn't sit on top of every page.
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const onInvitePage = pathname === "/" || pathname.startsWith("/messages");

  useEffect(() => {
    let cancelled = false;
    setVisibleFor(null);
    if (!user || !profile?.onboarded_at || !available) return;
    const userId = user.id;
    async function check() {
      let dismissed = false;
      try {
        dismissed = localStorage.getItem(pushPromptDismissalKey(userId)) === "1";
      } catch {
        /* Storage is optional. */
      }
      const enabled = await isPushEnabledOnThisDevice();
      if (
        !cancelled &&
        shouldOfferPush({
          signedIn: true,
          onboarded: true,
          available,
          supported: isPushSupported(),
          needsInstall: needsHomeScreenInstall(),
          enabled,
          dismissed,
          permission: typeof Notification === "undefined" ? "default" : Notification.permission,
        })
      )
        setVisibleFor(userId);
    }
    void check().catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [user?.id, profile?.onboarded_at, available]);

  if (!user || visibleFor !== user.id || !onInvitePage) return null;
  const needsInstall = needsHomeScreenInstall();

  function dismiss() {
    if (!user) return;
    try {
      localStorage.setItem(pushPromptDismissalKey(user.id), "1");
    } catch {
      /* Still dismiss for this visit. */
    }
    setVisibleFor(null);
  }

  async function activate() {
    if (!user || busy) return;
    if (needsInstall) {
      openInstallPrompt();
      return;
    }
    setBusy(true);
    try {
      await enablePush(user.id);
      setVisibleFor(null);
      toast.success("Phone notifications turned on");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Couldn't turn on notifications. Try again in Settings.",
      );
      if (typeof Notification !== "undefined" && Notification.permission === "denied") dismiss();
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      aria-label="Phone notification invitation"
      className="border-b border-border bg-background"
    >
      <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-2.5">
        <BellRing className="size-5 shrink-0 text-primary" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold leading-tight">
            Get notified about messages and replies
          </p>
          {needsInstall && (
            <p className="text-xs text-muted-foreground">
              On iPhone, add RevMate to your Home Screen first.
            </p>
          )}
        </div>
        <Button
          size="sm"
          className="shrink-0 rounded-full"
          onClick={() => void activate()}
          disabled={busy}
        >
          {busy ? <Loader2 className="animate-spin" /> : null}
          {needsInstall ? "Add" : busy ? "Turning on…" : "Turn on"}
        </Button>
        <button
          type="button"
          onClick={dismiss}
          disabled={busy}
          aria-label="Not now"
          className="flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-accent"
        >
          <X className="size-4" aria-hidden />
        </button>
      </div>
    </section>
  );
}
