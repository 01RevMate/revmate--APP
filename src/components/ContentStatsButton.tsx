import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  BarChart3,
  Bookmark,
  Eye,
  Heart,
  Link2,
  MessageCircle,
  Repeat2,
  Rss,
  Share2,
  Users,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ShareListingButton } from "@/components/ShareListingButton";
import {
  compactCount,
  fetchContentStats,
  totalShares,
  type ContentKind,
  type ContentStats,
} from "@/lib/contentStats";

/** Numbers the app already has on the post or advert itself. */
export type KnownCounts = {
  views?: number;
  saves?: number;
  likes?: number;
  comments?: number;
  reposts?: number;
};

type Tile = { icon: typeof Eye; label: string; hint: string; value: number | null | undefined };

function tilesFor(kind: ContentKind, known: KnownCounts, stats: ContentStats | null): Tile[] {
  const shares = totalShares(stats);
  if (kind === "listing") {
    return [
      {
        icon: Eye,
        label: "Views",
        hint: "Advert opened (once a day per member)",
        value: known.views,
      },
      {
        icon: Users,
        label: "People",
        hint: "Different members who opened it",
        value: stats?.people,
      },
      { icon: Bookmark, label: "Watching", hint: "Members who saved it", value: known.saves },
      {
        icon: Rss,
        label: "Seen in feed",
        hint: "Members who scrolled past it",
        value: stats?.feed_reach,
      },
      { icon: Share2, label: "Shares", hint: "Times it was shared", value: shares },
      {
        icon: Link2,
        label: "Link visits",
        hint: "Visits from shared links",
        value: stats?.link_visits,
      },
    ];
  }
  return [
    {
      icon: Users,
      label: "People reached",
      hint: "Members who saw it in the feed",
      value: stats?.people_reached,
    },
    { icon: Heart, label: "Likes", hint: "Likes and reactions", value: known.likes },
    { icon: MessageCircle, label: "Comments", hint: "Comments on it", value: known.comments },
    { icon: Repeat2, label: "Reposts", hint: "Reposted to followers", value: known.reposts },
    { icon: Share2, label: "Shares", hint: "Times it was shared", value: shares },
    {
      icon: Link2,
      label: "Link visits",
      hint: "Visits from shared links",
      value: stats?.link_visits,
    },
  ];
}

const DAY = new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "UTC" });
const dayName = (iso: string) => DAY.format(new Date(`${iso}T00:00:00Z`));

/** Views per day for the last week, one bar per day. Tap a bar to read it. */
function WeekBars({ daily }: { daily: { day: string; views: number }[] }) {
  const [picked, setPicked] = useState(daily.length - 1);
  const max = Math.max(1, ...daily.map((d) => d.views));
  const total = daily.reduce((sum, d) => sum + d.views, 0);
  const current = daily[picked] ?? daily[daily.length - 1];
  return (
    <section className="rounded-2xl bg-black/[0.04] p-4 dark:bg-white/[0.06]">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold">Last 7 days</h3>
        <p className="text-xs text-muted-foreground tabular-nums" aria-live="polite">
          {current
            ? `${dayName(current.day)}: ${current.views} ${current.views === 1 ? "view" : "views"}`
            : null}
          {" · "}
          {total} in total
        </p>
      </div>
      <div className="mt-3 flex h-20 items-end gap-1.5" role="group" aria-label="Views per day">
        {daily.map((d, i) => (
          <button
            key={d.day}
            type="button"
            onClick={() => setPicked(i)}
            onMouseEnter={() => setPicked(i)}
            onFocus={() => setPicked(i)}
            aria-label={`${dayName(d.day)}: ${d.views} ${d.views === 1 ? "view" : "views"}`}
            aria-pressed={i === picked}
            className="flex h-full flex-1 flex-col items-center justify-end gap-1"
          >
            <span
              className={`w-full max-w-7 rounded-t-[4px] transition-colors ${
                i === picked
                  ? "bg-primary dark:shadow-[0_0_12px_-2px_var(--color-primary)]"
                  : "bg-primary/45"
              }`}
              style={{ height: d.views ? `${Math.max(6, (d.views / max) * 100)}%` : "2px" }}
            />
          </button>
        ))}
      </div>
      <div className="mt-1.5 flex gap-1.5" aria-hidden>
        {daily.map((d, i) => (
          <span
            key={d.day}
            className={`flex-1 text-center text-[10px] ${i === picked ? "font-semibold text-foreground" : "text-muted-foreground"}`}
          >
            {dayName(d.day).slice(0, 1)}
          </span>
        ))}
      </div>
    </section>
  );
}

export function ContentStatsSheet({
  open,
  onOpenChange,
  kind,
  id,
  title,
  known,
  isSwap = false,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kind: ContentKind;
  id: string;
  title: string;
  known: KnownCounts;
  isSwap?: boolean;
}) {
  const { data: stats = null, isLoading } = useQuery({
    queryKey: ["content-stats", kind, id],
    queryFn: () => fetchContentStats(kind, id),
    enabled: open,
    staleTime: 30_000,
  });
  const tiles = tilesFor(kind, known, stats).filter(
    (t) => t.value != null || (isLoading && t.value === undefined),
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent variant="sheet" className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{kind === "listing" ? "Advert stats" : "Post stats"}</DialogTitle>
          <DialogDescription className="line-clamp-1">{title}</DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-2.5">
          {tiles.map(({ icon: Icon, label, hint, value }) => (
            <div key={label} className="rounded-2xl bg-black/[0.04] p-3.5 dark:bg-white/[0.06]">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Icon className="size-3.5" />
                {label}
              </p>
              <p className="mt-1 text-2xl font-semibold tracking-tight tabular-nums">
                {value == null ? (
                  <span className="text-muted-foreground/50">–</span>
                ) : (
                  compactCount(value)
                )}
              </p>
              <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">{hint}</p>
            </div>
          ))}
        </div>

        {kind === "listing" && stats?.daily && stats.daily.length > 0 && (
          <WeekBars daily={stats.daily} />
        )}

        {kind === "listing" && (
          <ShareListingButton
            listingId={id}
            title={title}
            isSwap={isSwap}
            className="w-full rounded-full! bg-primary font-semibold text-primary-foreground hover:bg-primary/90"
          />
        )}

        <p className="text-xs leading-relaxed text-muted-foreground">
          {kind === "listing"
            ? "Only you can see these. Most buyers aren't on RevMate yet, so sharing your advert in Facebook car groups and WhatsApp is the quickest way to get more views."
            : "Only you can see these. Your own views aren't counted."}
        </p>
      </DialogContent>
    </Dialog>
  );
}

/** A small chart icon that opens the stats for your own post or advert. */
export function ContentStatsButton({
  kind,
  id,
  title,
  known,
  className = "",
  label = false,
  isSwap = false,
}: {
  kind: ContentKind;
  id: string;
  title: string;
  known: KnownCounts;
  className?: string;
  label?: boolean;
  isSwap?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const name = kind === "listing" ? "Advert stats" : "Post stats";
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={name}
        title={name}
        className={className}
      >
        <BarChart3 className="size-4" />
        {label && "Stats"}
      </button>
      <ContentStatsSheet
        open={open}
        onOpenChange={setOpen}
        kind={kind}
        id={id}
        title={title}
        known={known}
        isSwap={isSwap}
      />
    </>
  );
}
