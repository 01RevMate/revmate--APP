import { useMemo, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Car,
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  Handshake,
  LayoutGrid,
  Lightbulb,
  MessageCircle,
  Minus,
  Navigation,
  RefreshCw,
  Tag,
  TriangleAlert,
  UserPlus,
  Users,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import {
  aiSummary,
  areaName,
  visitsArePartial,
  change,
  duration,
  fetchAnalytics,
  hourName,
  insights,
  pct,
  sourceName,
  sourceStats,
  areaTimes,
  fetchTiming,
  friendlyTime,
  JOIN_BUCKETS,
  type Timing,
  GLOSSARY,
  plainSummary,
  realSources,
  testVisits,
  WEEKDAYS,
  type PlainLine,
  type Analytics,
  type Insight,
  type Pair,
} from "@/lib/adminAnalytics";
import { actionTotals, fetchAdvertSteps, stepTotals, type AdvertSteps } from "@/lib/advertSteps";

// Admin → Analytics: everything in one place. Visits, where people come from,
// what they do, and what's working, from RevMate's own database (no outside
// analytics service). Counts only: no names, no message text.

const PERIODS = [
  { days: 1, label: "Today" },
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
  { days: 90, label: "90 days" },
];

// Sources keep the same colour everywhere (never by rank).
const SOURCE_SLOT: Record<string, number> = {
  tiktok: 1,
  facebook: 2,
  instagram: 3,
  whatsapp: 4,
  google: 5,
  invite: 6,
  "member-share": 7,
  direct: 8,
};
const sourceColour = (s: string) => `var(--viz-${SOURCE_SLOT[s] ?? 8})`;

const card = "rounded-2xl border border-border bg-card p-4";

const VIEW_KEY = "revmate:analytics-view";

export function AdminAnalytics() {
  const [days, setDays] = useState(7);
  // Simple first; "Everything" is one tap away. Remembered on this device only.
  const [view, setViewState] = useState<"simple" | "all">(() => {
    try {
      return typeof window !== "undefined" && localStorage.getItem(VIEW_KEY) === "all"
        ? "all"
        : "simple";
    } catch {
      return "simple";
    }
  });
  const setView = (v: "simple" | "all") => {
    setViewState(v);
    try {
      localStorage.setItem(VIEW_KEY, v);
    } catch {
      // Not saved; fine.
    }
  };
  const q = useQuery({
    queryKey: ["admin", "analytics", days],
    queryFn: () => fetchAnalytics(days),
    refetchInterval: 30_000,
    retry: false,
  });
  // Advert to offer steps (0107). Optional: the page works without it.
  const steps = useQuery({
    queryKey: ["admin", "advert-steps", days],
    queryFn: () => fetchAdvertSteps(days),
    refetchInterval: 60_000,
    retry: false,
  });
  // Time to join and time on screen (0108). Optional: the page works without it.
  const timing = useQuery({
    queryKey: ["admin", "analytics-timing", days],
    queryFn: () => fetchTiming(days),
    refetchInterval: 60_000,
    retry: false,
  });
  const t = timing.isError ? null : (timing.data ?? null);
  const a = q.data;

  return (
    <section className="viz-root mt-6 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Analytics</h2>
          <p className="text-sm text-muted-foreground">
            What's working, all in one place. Counts only, nobody is named.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void q.refetch()}
          className="flex size-10 shrink-0 items-center justify-center rounded-full border border-border bg-card"
          aria-label="Refresh"
        >
          <RefreshCw className={`size-4 ${q.isFetching ? "animate-spin" : ""}`} aria-hidden />
        </button>
      </div>

      <div
        className="grid grid-cols-2 gap-1 rounded-2xl bg-muted p-1"
        role="tablist"
        aria-label="View"
      >
        {(
          [
            ["simple", "Simple", LayoutGrid],
            ["all", "Everything", BookOpen],
          ] as const
        ).map(([v, label, Icon]) => (
          <button
            key={v}
            type="button"
            role="tab"
            aria-selected={view === v}
            onClick={() => setView(v)}
            className={`flex min-h-11 items-center justify-center gap-1.5 rounded-xl text-sm font-semibold transition ${
              view === v ? "bg-background shadow-sm" : "text-muted-foreground"
            }`}
          >
            <Icon className="size-4" aria-hidden />
            {label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-4 gap-1 rounded-full bg-muted p-1" role="tablist">
        {PERIODS.map((p) => (
          <button
            key={p.days}
            type="button"
            role="tab"
            aria-selected={days === p.days}
            onClick={() => setDays(p.days)}
            className={`min-h-9 rounded-full px-2 text-sm font-semibold transition ${
              days === p.days ? "bg-background shadow-sm" : "text-muted-foreground"
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {q.isError && (
        <div className={card}>
          <p className="font-semibold">Analytics isn't set up yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Run SQL step 60 (admin analytics) in Lovable Cloud → Database → SQL editor, then
            refresh.
          </p>
        </div>
      )}
      {!a && !q.isError && (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-muted" />
          ))}
        </div>
      )}
      {a && view === "simple" && <SimpleView a={a} t={t} onMore={() => setView("all")} />}
      {a && view === "all" && (
        <Dashboard a={a} t={t} steps={steps.isError ? null : (steps.data ?? null)} />
      )}
    </section>
  );
}

function Dashboard({ a, t, steps }: { a: Analytics; t: Timing | null; steps: AdvertSteps | null }) {
  const totals = useMemo(() => (steps ? stepTotals(steps.rows) : null), [steps]);
  // Before 0107 runs, fall back to the first day with any visits counted.
  const visitsSince = steps
    ? steps.visits_since
    : (a.daily.find((d) => d.visitors > 0 || d.views > 0)?.day ?? null);
  const partial = visitsArePartial(a, visitsSince);
  const tips = useMemo(() => insights(a, { visitsSince, steps: totals }), [a, visitsSince, totals]);
  const k = a.kpis;
  const vsLabel = a.days === 1 ? "vs yesterday" : `vs ${a.days} days before`;

  return (
    <>
      {partial && (
        <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
          <p className="font-semibold">Visit counts are still new</p>
          <p className="mt-0.5 text-muted-foreground">
            {visitsSince
              ? `Page visits have only been counted since ${shortDay(visitsSince)}.`
              : "Page visits haven't been counted yet."}{" "}
            Sign-ups, adverts and messages go further back, so don't compare them with visits or
            pick a best time until a full period has passed.
          </p>
        </div>
      )}

      <LiveNow a={a} />

      <Section title="What's working" hint="Fixes first, read from the numbers below.">
        <Insights tips={tips} />
      </Section>

      <Section title="At a glance" hint={vsLabel}>
        <div className="grid grid-cols-2 gap-2">
          <Kpi label="Visitors" pair={k.visitors} />
          <Kpi label="Sign-ups" pair={k.signups} />
          <Kpi
            label="Member visits"
            pair={k.active_members}
            hint="Members opening the app, per day"
          />
          <Kpi label="Page views" pair={k.page_views} />
          <Kpi label="Messages" pair={k.messages} />
          <Kpi label="Posts" pair={k.posts} />
          <Kpi label="New adverts" pair={k.adverts} />
          <Kpi label="Cars added" pair={k.garage_cars} />
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <Mini label="Members" value={a.totals.members} />
          <Mini label="Active 7 days" value={a.totals.active_7d} />
          <Mini label="Active 30 days" value={a.totals.active_30d} />
        </div>
      </Section>

      <Trend a={a} />

      <AdvertToOffer a={a} steps={steps} />

      <Sources a={a} partial={partial} />

      <Funnel a={a} partial={partial} />

      <JoinSpeed t={t} signups={a.kpis.signups[0]} />

      <ScreenTime t={t} />

      <WhenTheyVisit a={a} />

      <WhereTheyGo a={a} />

      <Engagement a={a} vsLabel={vsLabel} />

      {a.campaigns.length > 0 && (
        <Section
          title="Campaign links"
          hint="Visits from your /go and ad links. Each row is counted on its own; one person can be in more than one, so don't add them up."
        >
          <ul className="divide-y divide-border">
            {a.campaigns.map((c) => (
              <li
                key={`${c.campaign}:${c.source}`}
                className="flex items-center justify-between gap-3 py-2 text-sm"
              >
                <span className="min-w-0">
                  <span className="block truncate font-medium">{c.campaign}</span>
                  <span className="text-xs text-muted-foreground">{sourceName(c.source)}</span>
                </span>
                <span className="font-semibold tabular-nums">{c.visits}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <CopyForAi a={a} steps={steps} partial={partial} visitsSince={visitsSince} />

      <Glossary />
    </>
  );
}

// ---- Simple view ----

const PERIOD_WORDS: Record<number, string> = {
  1: "today",
  7: "in the last 7 days",
  30: "in the last 30 days",
  90: "in the last 90 days",
};

const LINE_ICON: Record<PlainLine["kind"], [LucideIcon, string]> = {
  people: [Users, "bg-sky-500"],
  join: [UserPlus, "bg-emerald-500"],
  source: [Navigation, "bg-violet-500"],
  page: [Eye, "bg-amber-500"],
  deal: [Handshake, "bg-rose-500"],
  quiet: [Minus, "bg-neutral-400"],
};

function IconTile({ icon: Icon, tile }: { icon: LucideIcon; tile: string }) {
  return (
    <span
      className={`flex size-9 shrink-0 items-center justify-center rounded-xl text-white ${tile}`}
    >
      <Icon className="size-[18px]" aria-hidden />
    </span>
  );
}

function SimpleView({ a, t, onMore }: { a: Analytics; t: Timing | null; onMore: () => void }) {
  const period = PERIOD_WORDS[a.days] ?? `in the last ${a.days} days`;
  const lines = plainSummary(a, period);
  const tips = insights(a, { visitsSince: a.daily[0]?.day ?? null, steps: null }).slice(0, 3);
  const k = a.kpis;
  return (
    <>
      <LiveNow a={a} />

      <div className={card}>
        <h3 className="text-lg font-bold">In plain English</h3>
        <ul className="mt-3 space-y-3">
          {lines.map((l) => {
            const [icon, tile] = LINE_ICON[l.kind];
            return (
              <li key={l.text} className="flex items-start gap-3">
                <IconTile icon={icon} tile={tile} />
                <p className="pt-1.5 text-[15px] leading-snug">{l.text}</p>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <BigNumber icon={Users} tile="bg-sky-500" label="People visited" pair={k.visitors} />
        <BigNumber icon={UserPlus} tile="bg-emerald-500" label="Joined" pair={k.signups} />
        <BigNumber icon={MessageCircle} tile="bg-violet-500" label="Messages" pair={k.messages} />
        <BigNumber icon={Tag} tile="bg-amber-500" label="New adverts" pair={k.adverts} />
      </div>

      <SourceDonut a={a} />

      <Journey a={a} />

      <JoinSpeed t={t} signups={k.signups[0]} />

      <ScreenTime t={t} />

      <VisitorsChart a={a} />

      {tips.length > 0 && (
        <Section title="What to do next" hint="Read from your numbers. Fixes first.">
          <Insights tips={tips} />
        </Section>
      )}

      <button
        type="button"
        onClick={onMore}
        className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-border bg-card text-[15px] font-semibold text-primary"
      >
        See every number <ArrowRight className="size-4" aria-hidden />
      </button>
    </>
  );
}

function BigNumber({
  icon,
  tile,
  label,
  pair,
}: {
  icon: LucideIcon;
  tile: string;
  label: string;
  pair: Pair;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-3.5">
      <IconTile icon={icon} tile={tile} />
      <p className="mt-2 text-3xl font-bold leading-none tabular-nums">
        {pair[0].toLocaleString("en-GB")}
      </p>
      <p className="mt-1 text-sm text-muted-foreground">{label}</p>
      <div className="mt-1">
        <ChangeBadge pair={pair} />
      </div>
    </div>
  );
}

/** Where people come from, as a ring: one slice per source, same colour everywhere. */
function SourceDonut({ a }: { a: Analytics }) {
  const rows = realSources(a)
    .filter((r) => r.visitors > 0)
    .sort((x, y) => y.visitors - x.visitors);
  const total = rows.reduce((s, r) => s + r.visitors, 0);
  const hidden = testVisits(a);
  return (
    <Section title="Where people come from" hint="Each slice is people who visited from there.">
      {total === 0 ? (
        <p className="text-sm text-muted-foreground">No visits counted yet.</p>
      ) : (
        <div className="flex items-center gap-4">
          <div className="relative size-36 shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={rows}
                  dataKey="visitors"
                  nameKey="source"
                  innerRadius="62%"
                  outerRadius="100%"
                  paddingAngle={rows.length > 1 ? 2 : 0}
                  stroke="none"
                  isAnimationActive={false}
                >
                  {rows.map((r) => (
                    <Cell key={r.source} fill={sourceColour(r.source)} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-bold tabular-nums">
                {total.toLocaleString("en-GB")}
              </span>
              <span className="text-[11px] text-muted-foreground">people</span>
            </div>
          </div>
          <ul className="min-w-0 flex-1 space-y-2">
            {rows.slice(0, 6).map((r) => (
              <li key={r.source} className="text-sm">
                <div className="flex items-center gap-2">
                  <Dot colour={sourceColour(r.source)} />
                  <span className="min-w-0 flex-1 truncate font-medium">
                    {sourceName(r.source)}
                  </span>
                  <span className="font-semibold tabular-nums">{r.visitors}</span>
                </div>
                {r.signups > 0 && (
                  <p className="ml-4 text-xs text-emerald-600 dark:text-emerald-400">
                    {r.signups} joined
                  </p>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      {hidden > 0 && (
        <p className="mt-3 text-xs text-muted-foreground">
          Not shown: {hidden} visits from you testing in Lovable. They're not real people, and
          they're no longer counted.
        </p>
      )}
    </Section>
  );
}

/** Visit → joined → car → message/advert, as big steps that shrink. */
function Journey({ a }: { a: Analytics }) {
  const f = a.funnel;
  const steps: { label: string; n: number; icon: LucideIcon; tile: string }[] = [
    { label: "Visited", n: f.visitors, icon: Eye, tile: "bg-sky-500" },
    { label: "Joined", n: f.signups, icon: UserPlus, tile: "bg-emerald-500" },
    { label: "Added a car", n: f.cars, icon: Car, tile: "bg-amber-500" },
    { label: "Sent a message", n: f.messagers, icon: MessageCircle, tile: "bg-violet-500" },
    { label: "Posted an advert", n: f.adverts, icon: Tag, tile: "bg-rose-500" },
  ];
  const top = Math.max(1, ...steps.map((s) => s.n));
  return (
    <Section
      title="From visit to member"
      hint="What happened to new people in this period. The biggest drop is what to fix."
    >
      <ol className="space-y-2.5">
        {steps.map((s, i) => {
          const prev = i > 0 ? steps[i - 1]!.n : null;
          const kept = prev ? pct(s.n, prev) : null;
          return (
            <li key={s.label} className="flex items-center gap-3">
              <IconTile icon={s.icon} tile={s.tile} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="font-medium">{s.label}</span>
                  <span className="tabular-nums">
                    <b className="text-base">{s.n.toLocaleString("en-GB")}</b>
                    {kept !== null && (
                      <span className="ml-1.5 text-xs text-muted-foreground">{kept}% of above</span>
                    )}
                  </span>
                </div>
                <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className={`h-full rounded-full ${s.tile}`}
                    style={{ width: `${Math.max(s.n ? 3 : 0, (s.n / top) * 100)}%` }}
                  />
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </Section>
  );
}

/** People visiting each day, one simple line. */
function VisitorsChart({ a }: { a: Analytics }) {
  if (a.days === 1) return null;
  const data = a.daily.map((d) => ({ ...d, name: shortDay(d.day) }));
  const best = [...a.daily].sort((x, y) => y.visitors - x.visitors)[0];
  return (
    <Section
      title="People visiting each day"
      hint={
        best && best.visitors ? `Busiest day: ${shortDay(best.day)} (${best.visitors})` : undefined
      }
    >
      <div className="h-40">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: -24 }}>
            <CartesianGrid vertical={false} stroke="var(--viz-grid)" />
            <XAxis
              dataKey="name"
              tick={{ fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              minTickGap={24}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fontSize: 11 }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              content={({ active, payload }) =>
                active && payload?.[0] ? (
                  <TipBox
                    label={String(payload[0].payload.name)}
                    value={`${payload[0].value} people`}
                  />
                ) : null
              }
            />
            <Area
              type="monotone"
              dataKey="visitors"
              stroke="var(--viz-1)"
              fill="var(--viz-1)"
              fillOpacity={0.18}
              strokeWidth={2}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Section>
  );
}

const sinceDay = (iso: string | null) =>
  iso
    ? new Date(`${iso}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" })
    : null;

/** How long guests take to make an account, from their first page. */
function JoinSpeed({ t, signups }: { t: Timing | null; signups: number }) {
  if (!t) {
    return (
      <Section title="How long people take to join">
        <p className="text-sm text-muted-foreground">
          Run SQL step 62 (analytics timing) to start timing sign-ups.
        </p>
      </Section>
    );
  }
  const top = Math.max(1, ...JOIN_BUCKETS.map((b) => t.buckets[b.key]));
  const since = sinceDay(t.joins_since);
  return (
    <Section
      title="How long people take to join"
      hint="From their first page to making an account, in the same visit."
    >
      {t.joins === 0 ? (
        <p className="text-sm text-muted-foreground">
          No sign-ups timed in this period yet. They're timed from now on.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-muted/50 p-3">
              <Clock className="size-5 text-emerald-600 dark:text-emerald-400" aria-hidden />
              <p className="mt-1 text-3xl font-bold tabular-nums">{friendlyTime(t.median_secs)}</p>
              <p className="text-xs text-muted-foreground">Typical time to join</p>
            </div>
            <div className="rounded-xl bg-muted/50 p-3">
              <Eye className="size-5 text-sky-600 dark:text-sky-400" aria-hidden />
              <p className="mt-1 text-3xl font-bold tabular-nums">{t.median_pages ?? "–"}</p>
              <p className="text-xs text-muted-foreground">Pages seen before joining</p>
            </div>
          </div>
          <ul className="mt-3 space-y-1.5">
            {JOIN_BUCKETS.map((b) => {
              const n = t.buckets[b.key];
              return (
                <li key={b.key} className="flex items-center gap-2 text-sm">
                  <span className="w-24 shrink-0 text-muted-foreground">{b.label}</span>
                  <span className="h-5 flex-1 overflow-hidden rounded-md bg-muted">
                    <span
                      className="block h-full rounded-md bg-emerald-500"
                      style={{ width: `${n ? Math.max(4, (n / top) * 100) : 0}%` }}
                    />
                  </span>
                  <span className="w-7 text-right font-semibold tabular-nums">{n}</span>
                </li>
              );
            })}
          </ul>
          {t.by_source.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {t.by_source.slice(0, 4).map((r) => (
                <span
                  key={r.source}
                  className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs"
                >
                  <Dot colour={sourceColour(r.source)} />
                  {sourceName(r.source)}: {r.joins} in {friendlyTime(r.median_secs)}
                </span>
              ))}
            </div>
          )}
          <p className="mt-3 text-xs text-muted-foreground">
            {t.joins} of {signups} sign-ups timed
            {signups > t.joins
              ? ". The rest joined on another visit or device, or before timing started"
              : ""}
            {since ? ` (timing since ${since})` : ""}.
          </p>
        </>
      )}
    </Section>
  );
}

/** Time on screen in each part of the app. */
function ScreenTime({ t }: { t: Timing | null }) {
  if (!t) return null;
  const rows = areaTimes(t).slice(0, 8);
  const top = Math.max(1, ...rows.map((r) => r.secs));
  const since = sinceDay(t.time_since);
  return (
    <Section
      title="Time spent in the app"
      hint="Only while it's open on screen. The bar is total time; the grey number is per visit to that page."
    >
      <div className="mb-3 grid grid-cols-2 gap-2">
        <div className="rounded-xl bg-muted/50 p-3">
          <p className="text-2xl font-bold tabular-nums">{friendlyTime(t.visit_median_secs)}</p>
          <p className="text-xs text-muted-foreground">Typical visit length</p>
        </div>
        <div className="rounded-xl bg-muted/50 p-3">
          <p className="text-2xl font-bold tabular-nums">{t.visit_median_pages ?? "–"}</p>
          <p className="text-xs text-muted-foreground">Pages in a typical visit</p>
        </div>
      </div>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">No time counted yet. It starts from now.</p>
      ) : (
        <ul className="space-y-2">
          {rows.map((r) => (
            <li key={r.area}>
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="truncate font-medium">{r.name}</span>
                <span className="shrink-0 tabular-nums">
                  <b>{friendlyTime(r.secs)}</b>
                  {r.perView !== null && (
                    <span className="ml-1.5 text-xs text-muted-foreground">
                      {friendlyTime(r.perView)} each
                    </span>
                  )}
                </span>
              </div>
              <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.max(3, (r.secs / top) * 100)}%`,
                    background: "var(--viz-3)",
                  }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
      {since && <p className="mt-3 text-xs text-muted-foreground">Counting since {since}.</p>}
    </Section>
  );
}

function Glossary() {
  return (
    <Section title="What the words mean">
      <dl className="space-y-2 text-sm">
        {GLOSSARY.map((g) => (
          <div key={g.word}>
            <dt className="font-semibold">{g.word}</dt>
            <dd className="text-muted-foreground">{g.means}</dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}

// ---- Pieces ----

function Section({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string | undefined;
  children: ReactNode;
}) {
  return (
    <div className={card}>
      <div className="mb-3">
        <h3 className="font-semibold">{title}</h3>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </div>
  );
}

function LiveNow({ a }: { a: Analytics }) {
  const guests = a.live.total - a.live.members;
  return (
    <div className="rounded-2xl border border-border bg-gradient-to-br from-emerald-500/10 to-transparent p-4">
      <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
        <span className="relative flex size-2.5">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-60" />
          <span className="relative inline-flex size-2.5 rounded-full bg-emerald-500" />
        </span>
        Live now
      </div>
      <p className="mt-1 text-4xl font-bold tabular-nums">{a.live.total}</p>
      <p className="text-sm text-muted-foreground">
        {a.live.total === 1 ? "person" : "people"} using RevMate · {a.live.members} member
        {a.live.members === 1 ? "" : "s"}, {guests} guest{guests === 1 ? "" : "s"}
      </p>
      {a.live.total > 0 && (
        <div className="mt-3 space-y-2">
          <ChipRow label="Looking at">
            {a.live.areas.map((x) => (
              <Chip key={x.area}>
                {areaName(x.area)} <b className="tabular-nums">{x.n}</b>
              </Chip>
            ))}
          </ChipRow>
          <ChipRow label="Came from">
            {a.live.sources
              .filter((x) => x.source !== "lovable")
              .map((x) => (
                <Chip key={x.source}>
                  <Dot colour={sourceColour(x.source)} />
                  {sourceName(x.source)} <b className="tabular-nums">{x.n}</b>
                </Chip>
              ))}
          </ChipRow>
        </div>
      )}
      <p className="mt-3 text-xs text-muted-foreground">
        On in the last 5 minutes. Updates every 30 seconds. Your own admin phone isn't counted.
      </p>
    </div>
  );
}

function ChipRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-1 text-xs text-muted-foreground">{label}</p>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

function Chip({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex min-h-7 items-center gap-1.5 rounded-full bg-background px-2.5 text-xs shadow-sm">
      {children}
    </span>
  );
}

function Dot({ colour }: { colour: string }) {
  return (
    <span className="inline-block size-2.5 shrink-0 rounded-full" style={{ background: colour }} />
  );
}

function Insights({ tips }: { tips: Insight[] }) {
  const [all, setAll] = useState(false);
  // Problems first, then what's working, then tips.
  const order = { bad: 0, good: 1, tip: 2 } as const;
  const sorted = [...tips].sort((x, y) => order[x.tone] - order[y.tone]);
  const shown = all ? sorted : sorted.slice(0, 5);
  return (
    <>
      <ul className="space-y-2">
        {shown.map((t, i) => (
          <InsightRow key={i} insight={t} />
        ))}
      </ul>
      {sorted.length > 5 && (
        <button
          type="button"
          onClick={() => setAll((v) => !v)}
          className="mt-2 min-h-9 w-full rounded-full bg-muted text-sm font-semibold"
        >
          {all ? "Show fewer" : `Show ${sorted.length - 5} more`}
        </button>
      )}
    </>
  );
}

function InsightRow({ insight }: { insight: Insight }) {
  const Icon =
    insight.tone === "good" ? CheckCircle2 : insight.tone === "bad" ? TriangleAlert : Lightbulb;
  const tone =
    insight.tone === "good"
      ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
      : insight.tone === "bad"
        ? "bg-red-500/10 text-red-700 dark:text-red-400"
        : "bg-amber-500/10 text-amber-700 dark:text-amber-400";
  const word = insight.tone === "good" ? "Working" : insight.tone === "bad" ? "Fix" : "Tip";
  return (
    <li className="flex gap-3 rounded-xl bg-muted/50 p-3">
      <span className={`flex size-8 shrink-0 items-center justify-center rounded-full ${tone}`}>
        <Icon className="size-4" aria-hidden />
      </span>
      <p className="text-sm">
        <span className="sr-only">{word}: </span>
        {insight.text}
      </p>
    </li>
  );
}

function ChangeBadge({ pair }: { pair: Pair }) {
  const c = change(pair);
  if (c === null) {
    return <span className="text-xs text-muted-foreground">new</span>;
  }
  const Icon = c > 0 ? ArrowUpRight : c < 0 ? ArrowDownRight : Minus;
  const colour = c > 0 ? "var(--viz-good)" : c < 0 ? "var(--viz-bad)" : undefined;
  return (
    <span
      className="inline-flex items-center gap-0.5 text-xs font-semibold tabular-nums"
      style={{ color: colour }}
    >
      <Icon className="size-3.5" aria-hidden />
      {c > 0 ? "+" : ""}
      {c}%
    </span>
  );
}

function Kpi({ label, pair, hint }: { label: string; pair: Pair; hint?: string }) {
  return (
    <div className="rounded-xl bg-muted/50 p-3" title={hint}>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-2xl font-bold tabular-nums">{pair[0].toLocaleString("en-GB")}</p>
      <div className="flex items-center justify-between gap-1">
        <ChangeBadge pair={pair} />
        <span className="text-[11px] text-muted-foreground tabular-nums">
          was {pair[1].toLocaleString("en-GB")}
        </span>
      </div>
    </div>
  );
}

function Mini({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-border p-2">
      <p className="text-lg font-bold tabular-nums">{value.toLocaleString("en-GB")}</p>
      <p className="text-[11px] leading-tight text-muted-foreground">{label}</p>
    </div>
  );
}

function TipBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-popover px-2.5 py-1.5 text-xs shadow-md">
      <p className="text-muted-foreground">{label}</p>
      <p className="font-semibold tabular-nums">{value}</p>
    </div>
  );
}

// ---- Trend chart ----

const METRICS = [
  { key: "visitors", label: "Visitors" },
  { key: "signups", label: "Sign-ups" },
  { key: "active", label: "Members active" },
  { key: "views", label: "Page views" },
  { key: "messages", label: "Messages" },
  { key: "posts", label: "Posts" },
  { key: "adverts", label: "Adverts" },
] as const;

const shortDay = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

function Trend({ a }: { a: Analytics }) {
  const [metric, setMetric] = useState<(typeof METRICS)[number]["key"]>("visitors");
  const label = METRICS.find((m) => m.key === metric)?.label ?? "";
  const total = a.daily.reduce((s, d) => s + d[metric], 0);
  if (a.days === 1) return null;
  return (
    <Section title="Trend" hint={`${label} each day · ${total.toLocaleString("en-GB")} in total`}>
      <div className="-mx-4 mb-2 flex gap-1.5 overflow-x-auto px-4 pb-1">
        {METRICS.map((m) => (
          <button
            key={m.key}
            type="button"
            onClick={() => setMetric(m.key)}
            className={`min-h-8 shrink-0 rounded-full px-3 text-xs font-semibold ${
              metric === m.key ? "bg-foreground text-background" : "bg-muted text-muted-foreground"
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>
      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={a.daily} margin={{ top: 8, right: 4, bottom: 0, left: -24 }}>
            <defs>
              <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--viz-1)" stopOpacity={0.3} />
                <stop offset="100%" stopColor="var(--viz-1)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="var(--viz-grid)" />
            <XAxis
              dataKey="day"
              tickFormatter={shortDay}
              tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
              tickLine={false}
              axisLine={false}
              minTickGap={24}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              cursor={{ stroke: "var(--muted-foreground)", strokeDasharray: "3 3" }}
              content={({ active, payload }) =>
                active && payload?.[0] ? (
                  <TipBox
                    label={shortDay(String(payload[0].payload.day))}
                    value={`${payload[0].value} ${label.toLowerCase()}`}
                  />
                ) : null
              }
            />
            <Area
              type="monotone"
              dataKey={metric}
              stroke="var(--viz-1)"
              strokeWidth={2}
              fill="url(#trendFill)"
              activeDot={{ r: 5, stroke: "var(--card)", strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer text-xs font-semibold text-muted-foreground">
          Show as a table
        </summary>
        <div className="mt-2 max-h-64 overflow-auto">
          <table className="w-full text-xs tabular-nums">
            <thead className="text-muted-foreground">
              <tr className="text-left">
                <th className="py-1 font-medium">Day</th>
                <th className="font-medium">Visitors</th>
                <th className="font-medium">Joined</th>
                <th className="font-medium">Active</th>
                <th className="font-medium">Msgs</th>
              </tr>
            </thead>
            <tbody>
              {[...a.daily].reverse().map((d) => (
                <tr key={d.day} className="border-t border-border">
                  <td className="py-1">{shortDay(d.day)}</td>
                  <td>{d.visitors}</td>
                  <td>{d.signups}</td>
                  <td>{d.active}</td>
                  <td>{d.messages}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </Section>
  );
}

// ---- Advert to offer ----

const STEP_LABELS = [
  { key: "view", label: "Opened an advert" },
  { key: "tap", label: "Tapped swap, offer or message" },
  { key: "asked_to_join", label: "Guests asked to join first" },
  { key: "back_after_join", label: "Joined and came back to the advert" },
  { key: "sent", label: "Sent a swap, offer or message" },
] as const;

function AdvertToOffer({ a, steps }: { a: Analytics; steps: AdvertSteps | null }) {
  const [source, setSource] = useState<string>("all");
  if (!steps) {
    return (
      <Section
        title="Advert to offer"
        hint="Where people drop off between seeing a car and making an offer."
      >
        <p className="text-sm text-muted-foreground">
          Starts counting once SQL step 61 has run. Until then: {a.kpis.swap_offers[0]} swap offers
          and {a.kpis.price_offers[0]} price offers were sent in this period.
        </p>
      </Section>
    );
  }
  const sources = [...new Set(steps.rows.map((r) => r.source))].sort();
  const t = stepTotals(steps.rows, source === "all" ? undefined : source);
  const sent = actionTotals(
    source === "all" ? steps.rows : steps.rows.filter((r) => r.source === source),
    "sent",
  );
  const top = Math.max(1, t.view);
  return (
    <Section
      title="Advert to offer"
      hint={
        steps.steps_since
          ? `Where people drop off between seeing a car and making an offer. Counted since ${shortDay(steps.steps_since)}.`
          : "Where people drop off between seeing a car and making an offer. Nothing counted yet."
      }
    >
      {sources.length > 1 && (
        <div className="-mx-4 mb-3 flex gap-1.5 overflow-x-auto px-4 pb-1">
          {["all", ...sources].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSource(s)}
              className={`inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-semibold ${
                source === s ? "bg-foreground text-background" : "bg-muted text-muted-foreground"
              }`}
            >
              {s !== "all" && <Dot colour={sourceColour(s)} />}
              {s === "all" ? "Everyone" : sourceName(s)}
            </button>
          ))}
        </div>
      )}
      <ul className="space-y-2">
        {STEP_LABELS.map((st, i) => {
          const n = t[st.key];
          const prevKey =
            i === 0
              ? null
              : st.key === "back_after_join"
                ? "asked_to_join"
                : st.key === "asked_to_join"
                  ? "tap"
                  : st.key === "sent"
                    ? "tap"
                    : "view";
          const rate = prevKey ? pct(n, t[prevKey]) : null;
          return (
            <li key={st.key}>
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span>{st.label}</span>
                <span className="tabular-nums">
                  <b>{n}</b>
                  {rate !== null && (
                    <span className="ml-1.5 text-xs text-muted-foreground">{rate}%</span>
                  )}
                </span>
              </div>
              <div className="mt-1 h-3 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.max(n ? 2 : 0, (n / top) * 100)}%`,
                    background: "var(--viz-1)",
                  }}
                />
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-xs text-muted-foreground">
        Sent: {sent.swap} swap, {sent.offer} price offer, {sent.message} first message. Few taps →
        look at the cars and what they ask for. Taps but few back after joining → fix sign-up.
      </p>
    </Section>
  );
}

// ---- Sources: TikTok vs Facebook vs … ----

function Sources({ a, partial }: { a: Analytics; partial: boolean }) {
  const rows = realSources(a).filter((r) => r.visitors > 0 || r.signups > 0);
  const maxVisitors = Math.max(1, ...rows.map((r) => r.visitors));
  return (
    <Section
      title="Where people come from"
      hint="TikTok vs Facebook vs everything else. Join % is guests who signed up."
    >
      {partial && (
        <p className="mb-3 rounded-lg bg-amber-500/10 p-2 text-xs">
          Visits are only counted from recently, but sign-ups cover the whole period, so join % is
          too high for now. Compare sign-ups and cars added instead.
        </p>
      )}
      {rows.length === 0 && (
        <p className="text-sm text-muted-foreground">No visits counted yet in this period.</p>
      )}
      <ul className="space-y-3">
        {rows.map((r) => {
          const st = sourceStats(r);
          return (
            <li key={r.source} className="rounded-xl bg-muted/50 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-2 font-semibold">
                  <Dot colour={sourceColour(r.source)} />
                  <span className="truncate">{sourceName(r.source)}</span>
                </span>
                <span className="text-sm tabular-nums">
                  <b>{r.visitors}</b> <span className="text-muted-foreground">visitors</span>
                </span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-background">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${(r.visitors / maxVisitors) * 100}%`,
                    background: sourceColour(r.source),
                  }}
                />
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2 text-center">
                <Stat
                  label="Joined"
                  value={`${r.signups}`}
                  sub={st.joinRate === null ? "" : `${st.joinRate}%`}
                />
                <Stat
                  label="Left at once"
                  value={st.leftAtOnce === null ? "–" : `${st.leftAtOnce}%`}
                />
                <Stat label="Avg time" value={r.visitors ? duration(st.avgTime) : "–"} />
                <Stat label="Pages / visit" value={r.visitors ? `${st.pagesPerVisit}` : "–"} />
                <Stat
                  label="Added a car"
                  value={`${r.cars}`}
                  sub={st.carRate === null ? "" : `${st.carRate}%`}
                />
                <Stat
                  label="Came back"
                  value={`${r.active_7d}`}
                  sub={st.backRate === null ? "" : `${st.backRate}%`}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-lg bg-background px-1 py-1.5">
      <p className="text-sm font-bold tabular-nums">
        {value}
        {sub ? <span className="ml-1 text-xs font-medium text-muted-foreground">{sub}</span> : null}
      </p>
      <p className="text-[11px] leading-tight text-muted-foreground">{label}</p>
    </div>
  );
}

// ---- New member journey ----

function Funnel({ a, partial }: { a: Analytics; partial: boolean }) {
  const f = a.funnel;
  const steps = [
    { label: "Guest visitors", n: f.visitors },
    { label: "Signed up", n: f.signups },
    { label: "Added a car", n: f.cars },
    { label: "Came back this week", n: f.came_back },
    { label: "Sent a message", n: f.messagers },
    { label: "Posted", n: f.posts },
    { label: "Posted an advert", n: f.adverts },
  ];
  const joiners = Math.max(1, f.signups);
  return (
    <Section
      title="New member journey"
      hint="What people who joined in this period went on to do. Find where most drop off."
    >
      {partial ? (
        <p className="mb-3 rounded-xl bg-muted/50 p-3 text-sm">
          <b>{f.signups}</b> signed up in this period. (A sign-up rate needs a full period of visit
          counts first.)
        </p>
      ) : (
        <div className="mb-3 flex items-center gap-3 rounded-xl bg-muted/50 p-3">
          <p className="text-3xl font-bold tabular-nums">{pct(f.signups, f.visitors) ?? 0}%</p>
          <p className="text-sm text-muted-foreground">
            of {f.visitors.toLocaleString("en-GB")} guest visitors signed up ({f.signups})
          </p>
        </div>
      )}
      <ul className="space-y-2">
        {steps.slice(1).map((s) => {
          const rate = pct(s.n, f.signups);
          return (
            <li key={s.label}>
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span>{s.label}</span>
                <span className="tabular-nums">
                  <b>{s.n}</b>
                  {rate !== null && (
                    <span className="ml-1.5 text-xs text-muted-foreground">{rate}%</span>
                  )}
                </span>
              </div>
              <div className="mt-1 h-3 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.max(s.n ? 2 : 0, (s.n / joiners) * 100)}%`,
                    background: "var(--viz-1)",
                  }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

// ---- When ----

function WhenTheyVisit({ a }: { a: Analytics }) {
  const hours = a.hours.map((h) => ({ ...h, name: hourName(h.hour) }));
  const week = a.weekdays.map((w) => ({ ...w, name: WEEKDAYS[w.dow - 1] }));
  const peak = [...a.hours].sort((x, y) => y.views - x.views)[0];
  return (
    <Section
      title="When people visit"
      hint={
        peak && peak.views
          ? `Busiest around ${hourName(peak.hour)} (UK time). Post just before.`
          : "UK time."
      }
    >
      <p className="mb-1 text-xs font-semibold text-muted-foreground">Page views by hour</p>
      <div className="h-36">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={hours} margin={{ top: 4, right: 0, bottom: 0, left: -28 }}>
            <CartesianGrid vertical={false} stroke="var(--viz-grid)" />
            <XAxis
              dataKey="name"
              interval={5}
              tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              cursor={{ fill: "var(--muted)" }}
              content={({ active, payload }) =>
                active && payload?.[0] ? (
                  <TipBox
                    label={String(payload[0].payload.name)}
                    value={`${payload[0].value} views`}
                  />
                ) : null
              }
            />
            <Bar dataKey="views" fill="var(--viz-1)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="mb-1 mt-4 text-xs font-semibold text-muted-foreground">Visitors by day</p>
      <div className="h-32">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={week} margin={{ top: 4, right: 0, bottom: 0, left: -28 }}>
            <CartesianGrid vertical={false} stroke="var(--viz-grid)" />
            <XAxis
              dataKey="name"
              tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              cursor={{ fill: "var(--muted)" }}
              content={({ active, payload }) =>
                active && payload?.[0] ? (
                  <TipBox
                    label={String(payload[0].payload.name)}
                    value={`${payload[0].value} visitors`}
                  />
                ) : null
              }
            />
            <Bar dataKey="visitors" fill="var(--viz-1)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Section>
  );
}

// ---- Where ----

function BarList({
  rows,
}: {
  rows: { key: string; label: string; n: number; note?: string | undefined }[];
}) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  return (
    <ul className="space-y-1.5">
      {rows.map((r) => (
        <li key={r.key} className="relative overflow-hidden rounded-lg bg-muted/50">
          <div
            className="absolute inset-y-0 left-0 rounded-lg opacity-20"
            style={{ width: `${(r.n / max) * 100}%`, background: "var(--viz-1)" }}
          />
          <div className="relative flex min-h-9 items-center justify-between gap-2 px-3 text-sm">
            <span className="truncate">{r.label}</span>
            <span className="shrink-0 tabular-nums">
              <b>{r.n.toLocaleString("en-GB")}</b>
              {r.note && <span className="ml-1.5 text-xs text-muted-foreground">{r.note}</span>}
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}

function WhereTheyGo({ a }: { a: Analytics }) {
  return (
    <>
      <Section title="First page people see" hint="Left % = left without opening a second page.">
        {a.landings.length ? (
          <BarList
            rows={a.landings.slice(0, 8).map((l) => {
              const left = pct(l.one_page, l.visitors);
              return {
                key: l.landing,
                label: areaName(l.landing),
                n: l.visitors,
                note: left === null ? undefined : `${left}% left`,
              };
            })}
          />
        ) : (
          <p className="text-sm text-muted-foreground">Nothing yet.</p>
        )}
      </Section>
      <Section title="Most used parts of the app" hint="Page views, members and guests together.">
        {a.areas.length ? (
          <BarList
            rows={a.areas.slice(0, 12).map((r) => ({
              key: r.area,
              label: areaName(r.area),
              n: r.views,
              note: r.guest_views ? `${r.guest_views} by guests` : undefined,
            }))}
          />
        ) : (
          <p className="text-sm text-muted-foreground">Nothing yet.</p>
        )}
      </Section>
    </>
  );
}

// ---- Engagement ----

function Engagement({ a, vsLabel }: { a: Analytics; vsLabel: string }) {
  const k = a.kpis;
  return (
    <Section title="Engagement" hint={vsLabel}>
      <div className="grid grid-cols-2 gap-2">
        <Kpi label="Likes" pair={k.likes} />
        <Kpi label="Comments" pair={k.comments} />
        <Kpi label="Advert views" pair={k.advert_views} />
        <Kpi label="Shares" pair={k.shares} />
        <Kpi label="Swap offers" pair={k.swap_offers} />
        <Kpi label="Price offers" pair={k.price_offers} />
      </div>

      {a.post_types.length > 0 && (
        <>
          <p className="mb-1 mt-4 text-xs font-semibold text-muted-foreground">
            Post types (avg likes + comments)
          </p>
          <BarList
            rows={a.post_types.map((t) => ({
              key: t.category,
              label: t.category,
              n: t.posts,
              note: `posts · ${t.avg_engagement} each`,
            }))}
          />
        </>
      )}

      {a.top_posts.length > 0 && (
        <>
          <p className="mb-1 mt-4 text-xs font-semibold text-muted-foreground">Top posts</p>
          <ul className="divide-y divide-border">
            {a.top_posts.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <Link
                  to="/posts/$postId"
                  params={{ postId: String(p.id) }}
                  className="min-w-0 truncate hover:underline"
                >
                  {p.body || "(photo)"}
                </Link>
                <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                  ♥ {p.likes} · 💬 {p.comments}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      {a.top_adverts.length > 0 && (
        <>
          <p className="mb-1 mt-4 text-xs font-semibold text-muted-foreground">
            Most viewed adverts
          </p>
          <ul className="divide-y divide-border">
            {a.top_adverts.map((l) => (
              <li key={l.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <Link
                  to="/marketplace/$listingId"
                  params={{ listingId: String(l.id) }}
                  className="min-w-0 truncate hover:underline"
                >
                  {l.title}
                </Link>
                <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                  {l.views} views{l.status !== "active" ? ` · ${l.status}` : ""}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
      {a.feedback > 0 && (
        <p className="mt-3 text-xs text-muted-foreground">
          {a.feedback} feedback message{a.feedback === 1 ? "" : "s"} in this period (Admin →
          Launch).
        </p>
      )}
    </Section>
  );
}

// ---- Copy for AI ----

function CopyForAi({
  a,
  steps,
  partial,
  visitsSince,
}: {
  a: Analytics;
  steps: AdvertSteps | null;
  partial: boolean;
  visitsSince: string | null;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-border p-4">
      <p className="font-semibold">Ask any AI what to improve</p>
      <p className="mt-1 text-sm text-muted-foreground">
        Copies these numbers as plain text (no names or messages). Paste it into ChatGPT, Claude or
        any AI and ask what to change.
      </p>
      <button
        type="button"
        onClick={() =>
          void navigator.clipboard
            .writeText(aiSummary(a, { steps, partial, visitsSince }))
            .then(() => toast.success("Copied. Paste it into your AI chat."))
            .catch(() => toast.error("Couldn't copy on this phone"))
        }
        className="mt-3 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-full bg-foreground px-4 text-sm font-semibold text-background"
      >
        <Copy className="size-4" aria-hidden /> Copy numbers for AI
      </button>
    </div>
  );
}
