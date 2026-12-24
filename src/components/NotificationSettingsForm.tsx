import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchNotificationSettings, saveNotificationSettings } from "@/lib/engagement";
import { Switch } from "@/components/ui/switch";
import { showSuccess } from "@/components/successToast";
import { useAuth } from "@/hooks/useAuth";

// What people can switch off. A muted kind isn't created at all: it won't be
// in Activity and won't buzz the phone. Grouped so the high-value ones
// (messages, offers, saved searches) come first.
const GROUPS: { title: string; note?: string; kinds: { id: string; label: string }[] }[] = [
  {
    title: "Messages & deals",
    note: "We suggest keeping these on.",
    kinds: [
      { id: "message", label: "Messages" },
      { id: "offer", label: "Offers on your adverts" },
      { id: "offer_update", label: "Replies to your offers" },
      { id: "search_alert", label: "New matches for your saved searches" },
      { id: "price_drop", label: "Price drops on your watchlist" },
      { id: "review_request", label: "Requests to review a purchase" },
    ],
  },
  {
    title: "Community",
    kinds: [
      { id: "comment", label: "Comments on your posts" },
      { id: "comment_reply", label: "Replies to your comments" },
      { id: "mention", label: "Mentions" },
      { id: "like", label: "Likes on your posts" },
      { id: "comment_like", label: "Likes on your comments" },
      { id: "repost", label: "Reposts" },
      { id: "profile_follow", label: "New followers" },
      { id: "meet_rsvp", label: "RSVPs to your meets" },
      { id: "meet_reminder", label: "Meet reminders" },
    ],
  },
  {
    title: "Garage & updates",
    kinds: [
      { id: "mot_reminder", label: "MOT reminders" },
      { id: "tax_reminder", label: "Road tax reminders" },
      { id: "car_like", label: "Likes on your cars" },
      { id: "car_follow", label: "People following your cars" },
      { id: "spotted", label: "Someone spotted your car" },
      { id: "issue_resolved", label: "Problems you followed get fixed" },
      { id: "resolve_prompt", label: "Reminders to update your problems" },
      { id: "weekly_recap", label: "Weekly recap" },
      { id: "rank_up", label: "Leaderboard rank changes" },
    ],
  },
];

type Saved = { quiet_hours: boolean; muted_kinds: string[] };

/** Keyed by account: nothing shown, saving or failed carries over to another member. */
export function NotificationSettingsForm({ userId }: { userId: string }) {
  return <SettingsForAccount key={userId} userId={userId} />;
}

function SettingsForAccount({ userId }: { userId: string }) {
  const queryClient = useQueryClient();
  // A save that finishes after sign-out or another account signing in is
  // ignored: no "Saved" and no switch changes for whoever is here now.
  const { user } = useAuth();
  const currentUid = useRef(user?.id ?? null);
  currentUid.current = user?.id ?? null;
  const live = useRef(true);
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
    };
  }, []);
  const stillHere = () => live.current && currentUid.current === userId;
  const {
    data: settings,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ["notification-settings", userId],
    queryFn: () => fetchNotificationSettings(userId),
  });
  // What the server last confirmed, and what's shown (may be ahead while saving).
  const confirmed = useRef<Saved>({ quiet_hours: false, muted_kinds: [] });
  const [shown, setShown] = useState<Saved>(confirmed.current);
  const [saving, setSaving] = useState<string | null>(null);
  const savingRef = useRef(false);
  const [failed, setFailed] = useState<string | null>(null);

  useEffect(() => {
    if (settings === undefined) return;
    const s = {
      quiet_hours: settings?.quiet_hours ?? false,
      muted_kinds: settings?.muted_kinds ?? [],
    };
    confirmed.current = s;
    // A background refresh mid-save doesn't move the switch; the save's own
    // result (or rollback) decides what's shown.
    if (!savingRef.current) setShown(s);
  }, [settings]);

  async function save(next: Saved, what: string, successText: string) {
    if (savingRef.current || !stillHere()) return;
    savingRef.current = true;
    setShown(next);
    setSaving(what);
    setFailed(null);
    let ok = false;
    try {
      await saveNotificationSettings(userId, next);
      ok = true;
    } catch {
      ok = false;
    }
    savingRef.current = false;
    if (!stillHere()) return;
    if (ok) {
      confirmed.current = next;
      queryClient.setQueryData(["notification-settings", userId], (old: unknown) =>
        old && typeof old === "object" ? { ...old, ...next } : old,
      );
      void queryClient.invalidateQueries({ queryKey: ["notification-settings", userId] });
      showSuccess("Saved", successText);
    } else {
      // Put the switch back to what's really saved.
      setShown(confirmed.current);
      setFailed(what);
    }
    setSaving(null);
  }

  if (isLoading) return <p className="text-sm text-muted-foreground">Loading…</p>;
  if (error)
    return (
      <p role="alert" className="text-sm">
        Couldn't load these settings.{" "}
        <button
          type="button"
          onClick={() => void refetch()}
          className="min-h-11 font-semibold text-primary underline"
        >
          Try again
        </button>
      </p>
    );

  const row = (
    id: string,
    title: string,
    on: boolean,
    toggle: (v: boolean) => void,
    sub?: string,
  ) => (
    <li key={id} className="flex min-h-12 items-center justify-between gap-4 py-2">
      <label htmlFor={`ns-${id}`} className="min-w-0 flex-1 text-[15px] leading-snug">
        {title}
        {sub && <span className="block text-xs text-muted-foreground">{sub}</span>}
        {failed === id && (
          <span role="alert" className="block text-xs text-destructive">
            Couldn't save. It's back to how it was — try again.
          </span>
        )}
      </label>
      <Switch
        id={`ns-${id}`}
        checked={on}
        disabled={saving !== null}
        aria-busy={saving === id}
        onCheckedChange={toggle}
      />
    </li>
  );

  return (
    <div className="space-y-5">
      <p className="text-sm text-muted-foreground">
        Switching something off stops it everywhere: it won't appear in Activity or buzz your phone.
      </p>
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Phone alerts overnight
        </p>
        <ul className="divide-y divide-border">
          {row(
            "quiet_hours",
            "Silence all phone alerts 10pm – 8am",
            shown.quiet_hours,
            (v) =>
              void save(
                { ...shown, quiet_hours: v },
                "quiet_hours",
                v ? "Phone alerts are silenced overnight." : "Overnight phone alerts are back on.",
              ),
            "Nothing buzzes overnight, even messages. Everything still waits in Activity.",
          )}
        </ul>
      </div>
      {GROUPS.map((g) => (
        <div key={g.title}>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {g.title}
          </p>
          {g.note && <p className="text-xs text-muted-foreground">{g.note}</p>}
          <ul className="divide-y divide-border">
            {g.kinds.map((k) => {
              const on = !shown.muted_kinds.includes(k.id);
              return row(k.id, k.label, on, (v) => {
                const muted = v
                  ? shown.muted_kinds.filter((id) => id !== k.id)
                  : [...shown.muted_kinds, k.id];
                void save(
                  { ...shown, muted_kinds: muted },
                  k.id,
                  `${k.label} ${v ? "on" : "off"}.`,
                );
              });
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
