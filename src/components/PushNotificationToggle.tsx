import { useEffect, useState } from "react";
import { BellRing, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { usePushFeature } from "@/lib/features";
import { fenceFor } from "@/lib/accountFence";
import {
  disablePush,
  enablePush,
  isPushEnabledOnThisDevice,
  isPushSupported,
  needsHomeScreenInstall,
} from "@/lib/push";

/** Settings switch for phone push notifications on this device. */
export function PushNotificationToggle({ userId }: { userId: string }) {
  const available = usePushFeature();
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!available) return;
    const fence = fenceFor(userId);
    setEnabled(null);
    void isPushEnabledOnThisDevice(userId)
      .then((on) => fence.alive() && setEnabled(on))
      .catch(() => fence.alive() && setEnabled(false));
  }, [available, userId]);

  if (!available) return null;

  if (needsHomeScreenInstall()) {
    return (
      <p className="flex items-start gap-2 text-sm text-muted-foreground">
        <Smartphone className="mt-0.5 size-4 shrink-0" />
        On iPhone, add RevMate to your Home Screen first (Share → Add to Home Screen), then open it
        from there and switch notifications on here.
      </p>
    );
  }
  if (!isPushSupported()) {
    return (
      <p className="text-sm text-muted-foreground">
        This browser doesn't support phone notifications.
      </p>
    );
  }

  async function toggle() {
    // Results that arrive after the account changed show and change nothing.
    const fence = fenceFor(userId);
    setBusy(true);
    try {
      if (enabled) {
        await disablePush(userId);
        if (!fence.alive()) return;
        setEnabled(false);
        toast.success("Phone notifications turned off on this device");
      } else {
        await enablePush(userId);
        if (!fence.alive()) return;
        setEnabled(true);
        toast.success("Phone notifications turned on");
      }
    } catch (err) {
      if (!fence.alive()) return;
      toast.error(err instanceof Error ? err.message : "Couldn't change notifications");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-11 items-center justify-between gap-4">
      <p className="flex items-start gap-2 text-sm">
        <BellRing className="mt-0.5 size-4 shrink-0 text-primary" />
        <span>
          Get likes, comments, messages and meet reminders on this device, even when RevMate is
          closed.
        </span>
      </p>
      <Switch
        checked={!!enabled}
        onCheckedChange={() => void toggle()}
        disabled={busy || enabled === null}
        aria-busy={busy}
        aria-label="Phone notifications"
      />
    </div>
  );
}
