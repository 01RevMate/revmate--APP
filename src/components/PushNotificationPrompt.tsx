import { useEffect, useState } from "react";
import { BellRing, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useProfile } from "@/hooks/useProfile";
import { usePushFeature } from "@/lib/features";
import { enablePush, isPushEnabledOnThisDevice, isPushSupported, needsHomeScreenInstall } from "@/lib/push";
import { pushPromptDismissalKey, shouldOfferPush } from "@/lib/pushPrompt";
import { openInstallPrompt } from "@/components/InstallAppPrompt";

/** An optional, device-specific invitation; never asks browser permission on load. */
export function PushNotificationPrompt() {
  const { user } = useAuth();
  const { data: profile } = useProfile();
  const available = usePushFeature();
  const [visibleFor, setVisibleFor] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setVisibleFor(null);
    if (!user || !profile?.onboarded_at || !available) return;
    const userId = user.id;
    async function check() {
      let dismissed = false;
      try { dismissed = localStorage.getItem(pushPromptDismissalKey(userId)) === "1"; } catch { /* Storage is optional. */ }
      const enabled = await isPushEnabledOnThisDevice();
      if (!cancelled && shouldOfferPush({
        signedIn: true, onboarded: true, available,
        supported: isPushSupported(), needsInstall: needsHomeScreenInstall(),
        enabled, dismissed,
        permission: typeof Notification === "undefined" ? "default" : Notification.permission,
      })) setVisibleFor(userId);
    }
    void check().catch(() => {});
    return () => { cancelled = true; };
  }, [user?.id, profile?.onboarded_at, available]);

  if (!user || visibleFor !== user.id) return null;
  const needsInstall = needsHomeScreenInstall();

  function dismiss() {
    if (!user) return;
    try { localStorage.setItem(pushPromptDismissalKey(user.id), "1"); } catch { /* Still dismiss for this visit. */ }
    setVisibleFor(null);
  }

  async function activate() {
    if (!user || busy) return;
    if (needsInstall) { openInstallPrompt(); return; }
    setBusy(true);
    try {
      await enablePush(user.id);
      setVisibleFor(null);
      toast.success("Phone notifications turned on");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't turn on notifications. Try again in Settings.");
      if (typeof Notification !== "undefined" && Notification.permission === "denied") dismiss();
    } finally { setBusy(false); }
  }

  return (
    <section aria-label="Phone notification invitation" className="border-b border-border bg-muted/40">
      <div className="mx-auto flex max-w-2xl flex-col gap-4 px-4 py-5">
        <div className="flex items-start gap-3">
          <BellRing className="mt-0.5 size-5 shrink-0 text-primary" />
          <div className="min-w-0 space-y-1">
            <h2 className="text-base font-semibold">Keep up with your car community</h2>
            <p className="text-sm text-muted-foreground">Get phone notifications for messages, comments and swap invitations.</p>
            {needsInstall && <p className="text-sm text-muted-foreground">On iPhone, add RevMate to your Home Screen, then open it there to turn notifications on.</p>}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => void activate()} disabled={busy}>
            {busy ? <Loader2 className="animate-spin" /> : <BellRing />}
            {needsInstall ? "Add to Home Screen" : busy ? "Turning on…" : "Turn on notifications"}
          </Button>
          <Button variant="ghost" onClick={dismiss} disabled={busy}>Not now</Button>
        </div>
      </div>
    </section>
  );
}