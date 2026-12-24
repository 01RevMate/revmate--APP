import { useEffect, useState } from "react";
import { toast } from "sonner";
import { BellOff, Heart, Moon } from "lucide-react";
import { looseDb } from "@/lib/looseDb";
import { Switch } from "@/components/ui/switch";

type Prefs = { quiet_hours: boolean; limit_nudges: boolean; limit_likes: boolean };
const OFF: Prefs = { quiet_hours: false, limit_nudges: false, limit_likes: false };

const ROWS: { key: keyof Prefs; icon: typeof Moon; tone: string; title: string; text: string }[] = [
  {
    key: "quiet_hours",
    icon: Moon,
    tone: "bg-indigo-500",
    title: "Quiet hours",
    text: "10pm to 8am, only messages, offers and swaps buzz your phone.",
  },
  {
    key: "limit_nudges",
    icon: BellOff,
    tone: "bg-amber-500",
    title: "Fewer tips and reminders",
    text: "At most 2 a day, and they pause if you're not opening them.",
  },
  {
    key: "limit_likes",
    icon: Heart,
    tone: "bg-pink-500",
    title: "Bundle likes",
    text: "At most 3 like buzzes an hour.",
  },
];

/**
 * Optional limits on phone buzzes (0112). All off unless the member turns
 * them on. The bell always shows everything. Hidden until the SQL has run.
 */
export function PushLimits({ userId }: { userId: string }) {
  const [prefs, setPrefs] = useState<Prefs | null>(null);
  const [busy, setBusy] = useState<keyof Prefs | null>(null);

  useEffect(() => {
    let live = true;
    Promise.resolve(
      looseDb
        .from("push_prefs")
        .select("quiet_hours, limit_nudges, limit_likes")
        .eq("user_id", userId)
        .limit(1),
    )
      .then(({ data, error }) => {
        if (!live || error) return;
        const row = Array.isArray(data) ? (data[0] as Prefs | undefined) : undefined;
        setPrefs(row ?? OFF);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [userId]);

  if (!prefs) return null;

  async function flip(key: keyof Prefs) {
    // One save at a time; extra taps while saving are ignored (keeps focus,
    // unlike disabling the switch).
    if (!prefs || busy) return;
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    setBusy(key);
    const { error } = await looseDb
      .from("push_prefs")
      .upsert({ user_id: userId, ...next, updated_at: new Date().toISOString() });
    setBusy(null);
    if (error) {
      setPrefs(prefs);
      toast.error("Couldn't save that. Try again.");
    }
  }

  return <PushLimitsView prefs={prefs} busy={busy} onFlip={(key) => void flip(key)} />;
}

/** The rows themselves (no data loading), so they can be checked on their own. */
export function PushLimitsView({
  prefs,
  busy,
  onFlip,
}: {
  prefs: Prefs;
  busy: keyof Prefs | null;
  onFlip: (key: keyof Prefs) => void;
}) {
  return (
    <div className="mt-4 space-y-1 border-t border-border pt-4">
      <p className="text-sm font-semibold">Calm my phone</p>
      <p className="pb-1 text-xs text-muted-foreground">
        Optional. Everything still shows in the bell inside RevMate.
      </p>
      {ROWS.map(({ key, icon: Icon, tone, title, text }) => {
        const on = prefs[key];
        return (
          // A normal row; only the track on the right is the switch (the global
          // switch styles in styles.css apply to anything with role="switch").
          <div key={key} className="flex w-full items-center gap-3 rounded-2xl p-2">
            <span
              aria-hidden
              className={`flex size-9 shrink-0 items-center justify-center rounded-xl text-white transition-transform duration-300 ${tone} ${on ? "scale-105" : "opacity-60 grayscale"}`}
            >
              <Icon className="size-4" />
            </span>
            <label htmlFor={`push-limit-${key}`} className="min-w-0 flex-1 cursor-pointer">
              <span
                id={`push-limit-${key}-title`}
                className="block text-sm font-semibold break-words"
              >
                {title}
              </span>
              <span
                id={`push-limit-${key}-text`}
                className="block text-xs text-muted-foreground break-words"
              >
                {text}
              </span>
            </label>
            <Switch
              id={`push-limit-${key}`}
              checked={on}
              aria-busy={busy === key}
              onCheckedChange={() => onFlip(key)}
              aria-labelledby={`push-limit-${key}-title`}
              aria-describedby={`push-limit-${key}-text`}
            />
          </div>
        );
      })}
    </div>
  );
}
