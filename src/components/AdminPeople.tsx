import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Bell,
  CarFront,
  ChevronRight,
  MessageCircle,
  Search,
  ShieldCheck,
  Tag,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { displayUsernameWithoutAt } from "@/lib/usernames";
import type { ModeratedProfile, PushStatus } from "@/lib/moderation";
import type { VerifiedType } from "@/lib/social";
import {
  activity,
  fetchPeopleStats,
  lastSeen,
  shortDate,
  sourceLabel,
  type ActivityLevel,
  type PersonStats,
} from "@/lib/adminPeople";

// Admin → People: one tidy card per member (activity, where they came from,
// garage, adverts, messages), tap for the full picture and account actions.
// Message counts only; what people write is never shown here.

type Access = "active" | "banned" | "removed";
type Props = {
  profiles: ModeratedProfile[];
  reportCount: (userId: string) => number;
  push: Map<string, PushStatus> | null | undefined;
  verified: Map<string, VerifiedType> | undefined;
  showBadges: boolean;
  onRole: (userId: string, username: string, role: "user" | "admin") => void;
  onAccess: (userId: string, username: string, status: Access) => void;
  onDelete: (userId: string, username: string) => void;
  onVerified: (userId: string, username: string, value: VerifiedType | null) => void;
};

type Filter = "all" | "active" | "selling" | "garage" | "new" | "blocked";
const FILTERS: [Filter, string][] = [
  ["all", "Everyone"],
  ["active", "Active this week"],
  ["selling", "Selling"],
  ["garage", "Has a car"],
  ["new", "New this week"],
  ["blocked", "Banned or removed"],
];
type Sort = "newest" | "active" | "messages";

const DOT: Record<ActivityLevel, string> = {
  today: "bg-emerald-500",
  week: "bg-emerald-400",
  month: "bg-amber-400",
  quiet: "bg-muted-foreground/40",
  never: "bg-muted-foreground/20",
};

export function AdminPeople(props: Props) {
  const { profiles } = props;
  const stats = useQuery({
    queryKey: ["admin", "people-stats"],
    queryFn: fetchPeopleStats,
    staleTime: 60_000,
  });
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("newest");
  const [openId, setOpenId] = useState<string | null>(null);
  const statsMap = stats.data ?? null;

  const rows = useMemo(() => {
    const weekAgo = Date.now() - 7 * 86_400_000;
    const term = q.trim().toLowerCase().replace(/^@/, "");
    return profiles
      .map((p) => {
        const s = statsMap?.get(p.user_id) ?? null;
        const seen = lastSeen(p.last_active_on, s);
        return { p, s, seen, act: activity(seen) };
      })
      .filter(({ p, s, seen }) => {
        if (term && !p.username.toLowerCase().replace(/^@/, "").includes(term)) return false;
        if (filter === "active") return Boolean(seen && seen.getTime() > weekAgo);
        if (filter === "selling") return (s?.adverts_live ?? 0) > 0;
        if (filter === "garage") return (s?.garage_cars ?? 0) > 0;
        if (filter === "new") return new Date(p.created_at).getTime() > weekAgo;
        if (filter === "blocked") return p.account_status !== "active";
        return true;
      })
      .sort((a, b) =>
        sort === "active"
          ? (b.seen?.getTime() ?? 0) - (a.seen?.getTime() ?? 0)
          : sort === "messages"
            ? (b.s?.messages_30d ?? 0) - (a.s?.messages_30d ?? 0)
            : new Date(b.p.created_at).getTime() - new Date(a.p.created_at).getTime(),
      );
  }, [profiles, statsMap, q, filter, sort]);

  const open = rows.find((r) => r.p.user_id === openId) ?? null;
  const activeWeek = profiles.filter((p) => {
    const seen = lastSeen(p.last_active_on, statsMap?.get(p.user_id));
    return seen && seen.getTime() > Date.now() - 7 * 86_400_000;
  }).length;

  return (
    <section className="mt-6">
      <h2 className="text-lg font-semibold">People</h2>
      <p className="text-sm text-muted-foreground">
        {profiles.length} members · {activeWeek} active this week. Tap someone for their cars,
        adverts and activity.
      </p>
      {stats.data === null && (
        <p className="mt-2 rounded-lg bg-amber-50 p-2 text-xs text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          Run SQL step 59 to see where people came from, garage and advert counts and message
          activity.
        </p>
      )}

      <div className="mt-4 flex gap-2">
        <label className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search username"
            className="w-full rounded-full border border-input bg-background py-2 pl-9 pr-3 text-sm"
          />
        </label>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as Sort)}
          aria-label="Sort"
          className="shrink-0 rounded-full border border-input bg-background px-3 py-2 text-sm"
        >
          <option value="newest">Newest</option>
          <option value="active">Last active</option>
          <option value="messages">Most messages</option>
        </select>
      </div>
      <div className="-mx-1 mt-3 flex gap-2 overflow-x-auto px-1 pb-2">
        {FILTERS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setFilter(id)}
            className={`min-h-9 shrink-0 rounded-full px-3 text-sm font-medium ${filter === id ? "bg-primary text-primary-foreground" : "bg-muted"}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-2 space-y-2">
        {rows.length === 0 && (
          <p className="rounded-xl bg-muted/60 p-4 text-sm text-muted-foreground">
            Nobody matches.
          </p>
        )}
        {rows.map(({ p, s, act }) => {
          const from = sourceLabel(s);
          const reports = props.reportCount(p.user_id);
          return (
            <button
              key={p.user_id}
              type="button"
              onClick={() => setOpenId(p.user_id)}
              className="flex w-full items-center gap-3 rounded-2xl border border-border bg-card p-3 text-left hover:bg-accent/40"
            >
              <Avatar url={p.avatar_url} name={p.username} />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span className="truncate font-semibold">
                    {displayUsernameWithoutAt(p.username)}
                  </span>
                  {p.role === "admin" && <Pill tone="blue">Admin</Pill>}
                  {p.account_status !== "active" && (
                    <Pill tone="red">{p.account_status === "banned" ? "Banned" : "Removed"}</Pill>
                  )}
                  {reports > 0 && (
                    <Pill tone="red">
                      {reports} report{reports === 1 ? "" : "s"}
                    </Pill>
                  )}
                </p>
                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span className={`size-2 shrink-0 rounded-full ${DOT[act.level]}`} /> {act.label}
                </p>
                {from && <p className="truncate text-xs text-muted-foreground">From {from}</p>}
                {s && (
                  <p className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs">
                    <Stat
                      icon={<CarFront className="size-3.5" />}
                      value={s.garage_cars}
                      label="in garage"
                    />
                    <Stat
                      icon={<Tag className="size-3.5" />}
                      value={s.adverts_live}
                      label="for sale"
                    />
                    <Stat
                      icon={<MessageCircle className="size-3.5" />}
                      value={s.messages_30d}
                      label="msgs (30d)"
                    />
                  </p>
                )}
              </div>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
            </button>
          );
        })}
      </div>

      <Dialog open={Boolean(open)} onOpenChange={(v) => !v && setOpenId(null)}>
        <DialogContent className="max-h-[88dvh] grid-cols-[minmax(0,1fr)] overflow-y-auto">
          {open && (
            <PersonDetail
              {...props}
              profile={open.p}
              stats={open.s}
              actLabel={open.act.label}
              level={open.act.level}
            />
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}

function PersonDetail({
  profile: p,
  stats: s,
  actLabel,
  level,
  ...props
}: Props & {
  profile: ModeratedProfile;
  stats: PersonStats | null;
  actLabel: string;
  level: ActivityLevel;
}) {
  const garage = useQuery({
    queryKey: ["admin", "person-garage", p.user_id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("garage_cars")
        .select("id, make, model, year, nickname, ownership_status")
        .eq("user_id", p.user_id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const adverts = useQuery({
    queryKey: ["admin", "person-adverts", p.user_id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("listings")
        .select("id, title, price, status, type, open_to_swaps, created_at")
        .eq("user_id", p.user_id)
        .order("created_at", { ascending: false })
        .limit(20);
      if (error) throw error;
      return data;
    },
  });
  const push = props.push?.get(p.user_id);
  const name = displayUsernameWithoutAt(p.username);
  const current = (garage.data ?? []).filter((c) => c.ownership_status === "current");
  const past = (garage.data ?? []).filter((c) => c.ownership_status !== "current");
  const live = (adverts.data ?? []).filter((a) => a.status === "active");
  const ended = (adverts.data ?? []).filter((a) => a.status !== "active");

  return (
    <>
      <DialogHeader>
        <div className="flex items-center gap-3">
          <Avatar url={p.avatar_url} name={p.username} size="lg" />
          <div className="min-w-0 text-left">
            <DialogTitle className="truncate">{name}</DialogTitle>
            <DialogDescription className="flex items-center gap-1.5">
              <span className={`size-2 rounded-full ${DOT[level]}`} /> {actLabel}
            </DialogDescription>
          </div>
        </div>
      </DialogHeader>

      <div className="grid grid-cols-2 gap-2 text-sm">
        <Box label="Joined" value={shortDate(p.created_at) ?? "—"} />
        <Box label="Last signed in" value={shortDate(s?.last_sign_in_at) ?? "—"} />
        <Box
          label="Came from"
          value={sourceLabel(s) ?? "Not known"}
          sub={s?.landing ?? undefined}
        />
        <Box
          label="Phone alerts"
          value={
            push
              ? `On${push.devices > 1 ? ` (${push.devices} devices)` : ""}`
              : props.push === null
                ? "—"
                : "Off"
          }
        />
      </div>

      <Section title="Messages" icon={<MessageCircle className="size-4" />}>
        {s ? (
          <div className="grid grid-cols-3 gap-2 text-center">
            <Num value={s.messages_7d} label="Last 7 days" />
            <Num value={s.messages_30d} label="Last 30 days" />
            <Num value={s.messages_total} label="All time" />
          </div>
        ) : (
          <p className="text-muted-foreground">Needs SQL step 59.</p>
        )}
        {s && (
          <p className="mt-2 text-xs text-muted-foreground">
            {s.chats} chat{s.chats === 1 ? "" : "s"}
            {s.last_message_at
              ? ` · last sent ${shortDate(s.last_message_at)}`
              : " · never sent one"}{" "}
            · {s.posts} post{s.posts === 1 ? "" : "s"}. Counts only, never what they wrote.
          </p>
        )}
      </Section>

      <Section title={`Garage (${current.length})`} icon={<CarFront className="size-4" />}>
        {garage.isLoading ? (
          <p className="text-muted-foreground">Loading…</p>
        ) : current.length === 0 ? (
          <p className="text-muted-foreground">No cars in their garage.</p>
        ) : (
          <ul className="space-y-1">
            {current.map((c) => (
              <li key={c.id}>
                {[c.year, c.make, c.model].filter(Boolean).join(" ")}
                {c.nickname ? ` “${c.nickname}”` : ""}
              </li>
            ))}
          </ul>
        )}
        {past.length > 0 && (
          <p className="mt-1 text-xs text-muted-foreground">
            Previously owned:{" "}
            {past.map((c) => [c.make, c.model].filter(Boolean).join(" ")).join(", ")}
          </p>
        )}
      </Section>

      <Section title={`For sale or swap (${live.length})`} icon={<Tag className="size-4" />}>
        {adverts.isLoading ? (
          <p className="text-muted-foreground">Loading…</p>
        ) : live.length === 0 ? (
          <p className="text-muted-foreground">Nothing live right now.</p>
        ) : (
          <ul className="space-y-1.5">
            {live.map((a) => (
              <li key={a.id}>
                <Link
                  to="/marketplace/$listingId"
                  params={{ listingId: a.id }}
                  className="font-medium text-primary hover:underline"
                >
                  {a.title}
                </Link>
                <span className="text-xs text-muted-foreground">
                  {" "}
                  · {a.price != null ? `£${Number(a.price).toLocaleString("en-GB")}` : "No price"}
                  {a.open_to_swaps ? " · swaps" : ""}
                </span>
              </li>
            ))}
          </ul>
        )}
        {ended.length > 0 && (
          <p className="mt-1 text-xs text-muted-foreground">
            {ended.length} ended advert{ended.length === 1 ? "" : "s"}
          </p>
        )}
      </Section>

      {p.moderation_note && (
        <p className="text-xs text-destructive">Admin note: {p.moderation_note}</p>
      )}

      <Section title="Account" icon={<ShieldCheck className="size-4" />}>
        <div className="grid grid-cols-2 gap-2">
          <Link
            to="/u/$username"
            params={{ username: p.username }}
            className="rounded-lg border border-input px-3 py-2 text-center text-xs font-medium"
          >
            View profile
          </Link>
          <button
            type="button"
            onClick={() =>
              props.onRole(p.user_id, p.username, p.role === "admin" ? "user" : "admin")
            }
            className="rounded-lg border border-input px-3 py-2 text-xs font-medium"
          >
            {p.role === "admin" ? "Remove admin" : "Make admin"}
          </button>
          {props.showBadges && (
            <select
              value={props.verified?.get(p.user_id) ?? ""}
              aria-label={`Verified badge for ${name}`}
              onChange={(e) =>
                props.onVerified(
                  p.user_id,
                  p.username,
                  (e.target.value || null) as VerifiedType | null,
                )
              }
              className="col-span-2 rounded-lg border border-input bg-background px-2 py-2 text-xs"
            >
              <option value="">No badge</option>
              <option value="club">Verified club</option>
              <option value="trader">Verified trader</option>
              <option value="creator">Verified creator</option>
            </select>
          )}
          {p.account_status === "active" ? (
            <>
              <button
                type="button"
                onClick={() => props.onAccess(p.user_id, p.username, "banned")}
                className="rounded-lg border border-destructive/40 px-3 py-2 text-xs text-destructive"
              >
                Ban
              </button>
              <button
                type="button"
                onClick={() => props.onAccess(p.user_id, p.username, "removed")}
                className="rounded-lg bg-destructive px-3 py-2 text-xs font-semibold text-white"
              >
                Remove
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => props.onAccess(p.user_id, p.username, "active")}
                className="rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground"
              >
                Restore
              </button>
              {p.role !== "admin" && (
                <button
                  type="button"
                  onClick={() => props.onDelete(p.user_id, p.username)}
                  className="rounded-lg bg-destructive px-3 py-2 text-xs font-semibold text-white"
                >
                  Delete for good
                </button>
              )}
            </>
          )}
        </div>
        {props.push !== undefined && !push && props.push !== null && (
          <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
            <Bell className="size-3.5" /> Phone notifications off
          </p>
        )}
      </Section>
    </>
  );
}

function Avatar({
  url,
  name,
  size = "md",
}: {
  url: string | null;
  name: string;
  size?: "md" | "lg";
}) {
  const cls = size === "lg" ? "size-12 text-base" : "size-10 text-sm";
  const initials = name.replace(/^@/, "").slice(0, 2).toUpperCase();
  return url && /^https?:\/\//.test(url) ? (
    <img src={url} alt="" className={`${cls} shrink-0 rounded-full object-cover`} loading="lazy" />
  ) : (
    <span className={`${cls} grid shrink-0 place-items-center rounded-full bg-muted font-semibold`}>
      {initials}
    </span>
  );
}

function Pill({ tone, children }: { tone: "blue" | "red"; children: React.ReactNode }) {
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${tone === "blue" ? "bg-sky-100 text-sky-800 dark:bg-sky-950/50 dark:text-sky-200" : "bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-200"}`}
    >
      {children}
    </span>
  );
}

function Stat({ icon, value, label }: { icon: React.ReactNode; value: number; label: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 ${value ? "text-foreground" : "text-muted-foreground"}`}
    >
      {icon} <span className="font-semibold">{value}</span> {label}
    </span>
  );
}

function Box({ label, value, sub }: { label: string; value: string; sub?: string | undefined }) {
  return (
    <div className="min-w-0 rounded-xl bg-muted/60 p-2.5">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="break-words font-semibold">{value}</p>
      {sub && <p className="truncate text-[11px] text-muted-foreground">{sub}</p>}
    </div>
  );
}

function Num({ value, label }: { value: number; label: string }) {
  return (
    <div className="rounded-xl bg-muted/60 p-2">
      <p className="text-lg font-bold">{value}</p>
      <p className="text-[11px] text-muted-foreground">{label}</p>
    </div>
  );
}

function Section({
  title,
  icon,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-border p-3 text-sm">
      <h3 className="mb-2 flex items-center gap-1.5 font-semibold">
        {icon} {title}
      </h3>
      {children}
    </div>
  );
}
