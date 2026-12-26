import { useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { X, BellRing, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { fenceFor } from "@/lib/accountFence";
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
import { dismissInstallPrompt, installPromptDismissed, isAppInstalled } from "@/lib/pwaInstall";
import { detectInAppBrowser } from "@/lib/inAppBrowser";
import { ShareAdvertCard } from "@/components/ShareAdvertCard";
import { findShareCandidate, type ShareCandidate } from "@/lib/shareNudge";
import { markShareNudgeDone } from "@/lib/listingShare";
import {
  nextNudge,
  PUSH_AFTER_MS,
  readNudges,
  rememberShownThisVisit,
  shownThisVisit,
  writeNudges,
  type NudgeKind,
} from "@/lib/nudgeStages";

/**
 * Small, one-at-a-time invitations on the feed and messages: notifications
 * first, then Add to Home Screen on a later day (see nudgeStages). Never asks
 * browser permission on load, and never shows both in one visit.
 */
export function PushNotificationPrompt() {
  const { user } = useAuth();
  const { data: profile } = useProfile();
  const available = usePushFeature();
  const [shown, setShown] = useState<{ userId: string; kind: NudgeKind; advert: boolean } | null>(
    null,
  );
  const [shareAd, setShareAd] = useState<ShareCandidate | null>(null);
  const [busy, setBusy] = useState(false);
  const [tick, setTick] = useState(0);
  // Only on the home and messages screens, so it doesn't sit on top of every page.
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const onInvitePage = pathname === "/" || pathname.startsWith("/messages");

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (!user || !profile?.onboarded_at || !onInvitePage) return;
    const userId = user.id;
    async function check() {
      // First: a day after posting, ask the seller to share their advert (Home only).
      const visit = shownThisVisit();
      if (pathname === "/" && (visit == null || visit === "share")) {
        const ad = await findShareCandidate(userId);
        if (cancelled) return;
        if (ad) {
          rememberShownThisVisit("share");
          setShareAd(ad);
          setShown({ userId, kind: "share", advert: true });
          return;
        }
      }
      let dismissed = false;
      try {
        dismissed = localStorage.getItem(pushPromptDismissalKey(userId)) === "1";
      } catch {
        /* Storage is optional. */
      }
      const enabled = available
        ? await isPushEnabledOnThisDevice(userId).catch(() => false)
        : false;
      if (cancelled) return;
      const pushWanted = shouldOfferPush({
        signedIn: true,
        onboarded: true,
        available,
        supported: isPushSupported(),
        needsInstall: needsHomeScreenInstall(),
        enabled,
        dismissed,
        permission: typeof Notification === "undefined" ? "default" : Notification.permission,
      });
      const installWanted = !isAppInstalled() && !installPromptDismissed() && !detectInAppBrowser();
      let state = readNudges(userId);
      const now = Date.now();
      if (state.firstSeenAt == null) state = writeNudges(userId, { firstSeenAt: now });
      const kind = nextNudge(state, {
        now,
        pushWanted,
        installWanted,
        shownThisVisit: shownThisVisit(),
      });
      if (kind) {
        rememberShownThisVisit(kind);
        setShown({ userId, kind, advert: state.activeReason === "advert" });
      } else {
        setShown(null);
        // Still looking around the feed: check again once the short wait is up.
        if (pushWanted && state.activeAt == null) {
          const wait = (state.firstSeenAt ?? now) + PUSH_AFTER_MS - now;
          if (wait > 0) timer = setTimeout(() => setTick((t) => t + 1), wait + 500);
        }
      }
    }
    void check().catch(() => {});
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [user?.id, profile?.onboarded_at, available, onInvitePage, pathname, tick]);

  if (!user || !shown || shown.userId !== user.id || !onInvitePage) return null;
  if (shown.kind === "share") {
    if (!shareAd || pathname !== "/") return null;
    return (
      <ShareAdvertCard
        ad={shareAd}
        onDone={() => {
          markShareNudgeDone(user.id, shareAd.id);
          setShown(null);
        }}
      />
    );
  }
  const needsInstall = needsHomeScreenInstall();

  function close() {
    setShown(null);
  }

  function dismissPush() {
    if (!user) return;
    try {
      localStorage.setItem(pushPromptDismissalKey(user.id), "1");
    } catch {
      /* Still dismiss for this visit. */
    }
    writeNudges(user.id, { pushDoneAt: Date.now() });
    close();
  }

  async function activate() {
    if (!user || busy) return;
    if (needsInstall) {
      openInstallPrompt();
      return;
    }
    const fence = fenceFor(user.id);
    const uid = user.id;
    setBusy(true);
    try {
      await enablePush(uid);
      if (!fence.alive()) return;
      writeNudges(uid, { pushDoneAt: Date.now() });
      close();
      toast.success("Notifications are on");
    } catch (error) {
      if (!fence.alive()) return;
      toast.error(
        error instanceof Error
          ? error.message
          : "Couldn't turn on notifications. Try again in Settings.",
      );
      if (typeof Notification !== "undefined" && Notification.permission === "denied")
        dismissPush();
    } finally {
      setBusy(false);
    }
  }

  if (shown.kind === "install") {
    return (
      <Banner
        label="Add RevMate to your Home Screen"
        icon={
          <img src="/icon-192.png" alt="" className="size-8 shrink-0 rounded-[0.6rem] shadow-sm" />
        }
        title="Add RevMate to Home Screen"
        hint="Opens full screen, like an app. Free."
        action="Show me"
        onAction={() => openInstallPrompt()}
        onDismiss={() => {
          dismissInstallPrompt();
          close();
        }}
      />
    );
  }

  return (
    <Banner
      label="Notification invitation"
      icon={
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
          <BellRing className="size-4" aria-hidden />
        </span>
      }
      title={
        shown.advert ? "Know when someone messages you" : "Get notified about messages and replies"
      }
      hint={needsInstall ? "On iPhone, add RevMate to your Home Screen first." : null}
      action={needsInstall ? "Add" : busy ? "Turning on…" : "Turn on"}
      busy={busy}
      onAction={() => void activate()}
      onDismiss={dismissPush}
    />
  );
}

function Banner({
  label,
  icon,
  title,
  hint,
  action,
  busy = false,
  onAction,
  onDismiss,
}: {
  label: string;
  icon: React.ReactNode;
  title: string;
  hint: string | null;
  action: string;
  busy?: boolean;
  onAction: () => void;
  onDismiss: () => void;
}) {
  return (
    <section
      aria-label={label}
      className="px-3 pt-2 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-1"
    >
      <div className="mx-auto flex max-w-2xl items-center gap-3 rounded-2xl border border-border/60 bg-card/80 px-3 py-2.5 shadow-sm backdrop-blur-xl dark:shadow-[0_0_24px_-10px_rgba(255,255,255,0.3)]">
        {icon}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold leading-snug">{title}</p>
          {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
        </div>
        <Button size="sm" className="shrink-0 rounded-full" onClick={onAction} disabled={busy}>
          {busy ? <Loader2 className="animate-spin" /> : null}
          {action}
        </Button>
        <button
          type="button"
          onClick={onDismiss}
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
