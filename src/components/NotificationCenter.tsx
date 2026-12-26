import { useEffect, useMemo, useRef, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { sendDueRelistReminders } from "@/lib/endReasons";
import { nudgeMyWaitingChats } from "@/lib/growth";
import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import {
  AtSign,
  BarChart3,
  Bell,
  Crown,
  TrendingDown,
  TrendingUp,
  Trophy,
  CalendarClock,
  CalendarDays,
  Car,
  CheckCircle2,
  Eye,
  Heart,
  HelpCircle,
  Megaphone,
  MessageCircle,
  Repeat2,
  Reply,
  ShieldCheck,
  UserPlus,
  Users,
  X,
  ChevronLeft,
  ExternalLink,
  Loader2,
  Settings2,
  CheckCheck,
  ClipboardCheck,
  Landmark,
  Stethoscope,
  BadgePoundSterling,
  BellRing,
  Star,
  Package,
  Gavel,
  Award,
  Zap,
  Store,
  ShieldAlert,
  Repeat,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { settleDueAuctions } from "@/lib/auctions";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { displayUsernameWithoutAt } from "@/lib/usernames";
import { useSocialFeatures } from "@/lib/features";
import type { Tables } from "@/integrations/supabase/types";
import { externalUpdateLink, notificationHref } from "@/lib/notificationLinks";
import {
  MAX_PAGES,
  PAGE_SIZE,
  nextCursor,
  olderThan,
  uniqueById,
  type Cursor,
} from "@/lib/notificationPages";
import {
  CATEGORIES,
  groupNotifications,
  matchesFilter,
  sectionGroups,
  unreadBundles,
  type Filter,
  type NotificationGroup,
} from "@/lib/notificationGroups";
import { Avatar } from "@/components/Avatar";
import { showSuccess } from "@/components/successToast";
import { useIsMobile } from "@/hooks/use-mobile";

type NotificationWithContext = Tables<"notifications"> & {
  // Public profile fields only (the same name and picture shown on posts).
  actor: Pick<Tables<"profiles">, "username" | "avatar_url"> | null;
  community_groups: Pick<Tables<"community_groups">, "slug" | "name"> | null;
};

function actorSummary(items: NotificationWithContext[]) {
  const names = [
    ...new Set(items.map((n) => displayUsernameWithoutAt(n.actor?.username, "A member"))),
  ];
  if (names.length <= 1) return names[0] ?? "A member";
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  const others = names.length - 1;
  return `${names[0]} and ${others} others`;
}

function notificationDetails(notification: NotificationWithContext, actorLabel?: string) {
  const actor = actorLabel ?? displayUsernameWithoutAt(notification.actor?.username, "A member");
  const group = notification.community_groups?.name ?? "the group";
  switch (notification.kind) {
    case "comment":
      return { Icon: MessageCircle, text: `${actor} commented on your post` };
    case "message":
      return {
        Icon: MessageCircle,
        text: `${actor} ${notification.message ?? "sent you a message"}`,
      };
    case "like":
      return { Icon: Heart, text: `${actor} liked your post` };
    case "friend_request":
      return { Icon: UserPlus, text: `${actor} sent you a friend request` };
    case "friend_accepted":
      return { Icon: CheckCircle2, text: `${actor} accepted your friend request` };
    case "profile_follow":
      return { Icon: UserPlus, text: `${actor} started following you` };
    case "car_like":
      return { Icon: Car, text: `${actor} liked a car in your garage` };
    case "car_follow":
      return { Icon: UserPlus, text: `${actor} started following your car` };
    case "answer":
      return { Icon: HelpCircle, text: `${actor} answered your question` };
    case "join_request":
      return { Icon: Users, text: `${actor} requested to join ${group}` };
    case "membership":
      return {
        Icon: Users,
        text: `${actor} ${notification.message ?? "updated your membership in"} ${group}`,
      };
    case "post_review":
      return {
        Icon: ShieldCheck,
        text: `${actor} ${notification.message ?? "reviewed your post in"} ${group}`,
      };
    case "business_update":
      return { Icon: Store, text: notification.message ?? "There's news about your business" };
    case "business_review":
      return { Icon: Star, text: `${actor} ${notification.message ?? "reviewed your business"}` };
    case "business_admin":
      return { Icon: ShieldAlert, text: notification.message ?? "A business needs checking" };
    case "swap":
    case "swap_update":
      return { Icon: Repeat, text: `${actor} ${notification.message ?? "updated a swap"}` };
    case "app_update":
      return { Icon: Megaphone, text: notification.message ?? "There is a new RevMate update" };
    case "mention":
      return { Icon: AtSign, text: `${actor} mentioned you` };
    case "comment_reply":
      return { Icon: Reply, text: `${actor} replied to your comment` };
    case "comment_like":
      return { Icon: Heart, text: `${actor} liked your comment` };
    case "repost":
      return { Icon: Repeat2, text: `${actor} reposted your post` };
    case "spotted":
      return { Icon: Eye, text: `${actor} spotted your car` };
    case "meet_rsvp":
      return {
        Icon: CalendarDays,
        text: `${actor} ${notification.message ?? "is going to your meet"}`,
      };
    case "meet_reminder":
      return {
        Icon: CalendarClock,
        text: notification.message ?? "A meet you're going to is coming up soon",
      };
    case "car_of_week":
      return { Icon: Crown, text: notification.message ?? "Your car is Car of the Week!" };
    case "weekly_recap":
      return { Icon: BarChart3, text: notification.message ?? "Your weekly recap is ready" };
    case "rank_up":
      return { Icon: TrendingUp, text: notification.message ?? "Your car moved up the rankings" };
    case "challenge":
      return { Icon: Trophy, text: notification.message ?? "You won a challenge!" };
    case "price_drop":
      return {
        Icon: TrendingDown,
        text: notification.message ?? "Something on your watchlist dropped in price",
      };
    case "mot_reminder":
      return { Icon: ClipboardCheck, text: notification.message ?? "Your MOT is due soon" };
    case "tax_reminder":
      return { Icon: Landmark, text: notification.message ?? "Your road tax is due soon" };
    case "issue_resolved":
      return {
        Icon: CheckCircle2,
        text: notification.message ?? "A problem you followed was fixed",
      };
    case "search_alert":
      return {
        Icon: BellRing,
        text: notification.message ?? "Something new matches your saved search",
      };
    case "offer":
      return {
        Icon: BadgePoundSterling,
        text: `${actor} ${notification.message ?? "made an offer on your listing"}`,
      };
    case "offer_update":
      return {
        Icon: BadgePoundSterling,
        text: `${actor} ${notification.message ?? "replied to an offer"}`,
      };
    case "review_request":
      return { Icon: Star, text: notification.message ?? "How was your purchase? Leave a review" };
    case "resolve_prompt":
      return { Icon: Stethoscope, text: notification.message ?? "Did you fix your car problem?" };
    case "order_update":
      return { Icon: Package, text: notification.message ?? "Your order has been updated" };
    case "auction_bid":
    case "auction_outbid":
    case "auction_ended":
      return { Icon: Gavel, text: notification.message ?? "Auction update" };
    case "auction_won":
      return { Icon: Trophy, text: notification.message ?? "You won an auction!" };
    case "badge":
      return { Icon: Award, text: notification.message ?? "You earned a new badge" };
    case "charge_request":
      return {
        Icon: Zap,
        text: `Lendawatt · ${actor} ${notification.message ?? "asked to use your charger"}`,
      };
    case "charge_update":
      return {
        Icon: Zap,
        text: `Lendawatt · ${actor} ${notification.message ?? "replied to your charge request"}`,
      };
    default:
      return { Icon: Bell, text: "You have a new RevMate notification" };
  }
}

// System notices (no person behind them) show an icon, not an avatar.
const SYSTEM_KINDS = new Set([
  "app_update",
  "mot_reminder",
  "tax_reminder",
  "weekly_recap",
  "rank_up",
  "car_of_week",
  "challenge",
  "badge",
  "price_drop",
  "search_alert",
  "meet_reminder",
  "issue_resolved",
  "resolve_prompt",
  "review_request",
  "order_update",
  "auction_bid",
  "auction_outbid",
  "auction_ended",
  "auction_won",
  "business_update",
  "business_admin",
]);

const shortTime = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : formatDistanceToNow(d, { addSuffix: true });
};

/** Radix outside-interaction guard: taps on a toast belong to the toast. */
function keepOpenForToast(e: { target: EventTarget | null; preventDefault: () => void }) {
  if (e.target instanceof Element && e.target.closest("[data-sonner-toaster]")) e.preventDefault();
}

export function NotificationCenter() {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const client = useQueryClient();
  const isMobile = useIsMobile();
  const [open, setOpen] = useState(false);
  const bellRef = useRef<HTMLButtonElement>(null);
  // Newest first, 50 at a time, up to MAX_PAGES. Each page starts after the
  // last row of the one before (created_at, then id), so refreshing never
  // skips or repeats rows. Filtered by user_id as well as RLS, and the id
  // comes from the query key, so a switch mid-request can't mix accounts.
  const {
    data: pages,
    error,
    isLoading,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ["notifications", userId],
    enabled: !!userId,
    refetchInterval: 15000,
    initialPageParam: null as Cursor | null,
    queryFn: async ({ queryKey, pageParam, signal }) => {
      const uid = queryKey[1] as string;
      let q = supabase
        .from("notifications")
        .select(
          "*, actor:profiles!notifications_actor_id_fkey(username, avatar_url), community_groups(slug, name)",
        )
        .eq("user_id", uid);
      if (pageParam) q = q.or(olderThan(pageParam));
      const { data, error } = await q
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(PAGE_SIZE)
        .abortSignal(signal);
      if (error) throw error;
      return (data ?? []).filter((n) => n.user_id === uid);
    },
    getNextPageParam: nextCursor,
  });
  const notifications = useMemo(() => uniqueById((pages?.pages ?? []).flat()), [pages]);
  const reachedLimit = (pages?.pages.length ?? 0) >= MAX_PAGES && !hasNextPage;
  // How many unread rows exist in total, so unread items older than what's
  // loaded still count and "all caught up" is never shown wrongly. If this
  // count fails, it's "unknown" (not 0): we never claim all caught up then.
  const unreadCount = useQuery({
    queryKey: ["notifications", userId, "unread-count"],
    enabled: !!userId,
    refetchInterval: 15000,
    queryFn: async ({ queryKey, signal }) => {
      const { count, error } = await supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", queryKey[1] as string)
        .is("read_at", null)
        .abortSignal(signal);
      if (error) throw error;
      return count ?? 0;
    },
  });
  // Meet reminders have no scheduler: whoever opens the app first nudges the
  // database to send any that are due (it only ever sends each one once).
  const social = useSocialFeatures();
  useEffect(() => {
    if (!user || !social) return;
    void supabase.rpc("send_due_meet_reminders").then(() => undefined);
  }, [user, social]);
  // Same for MOT/tax reminders and "did you fix it?" nudges (0045). Before
  // that SQL runs these calls just fail quietly.
  useEffect(() => {
    if (!user) return;
    void supabase.rpc("send_my_car_reminders").then(() => undefined);
    // "Taking a break" advert relist nudges (0103).
    sendDueRelistReminders();
    // One "someone is waiting for your reply" nudge per unanswered chat (0109).
    nudgeMyWaitingChats();
    void supabase.rpc("send_my_resolve_prompts").then(() => undefined);
    // Close any finished auctions (0068) and tell winners and sellers.
    settleDueAuctions();
  }, [user]);
  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel(`notifications:${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${user.id}`,
        },
        () => client.invalidateQueries({ queryKey: ["notifications", user.id] }),
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [client, user]);
  // Another account signing in on this device closes the panel, and so does
  // going to another page (including the browser's Back).
  const location = useRouterState({ select: (s) => s.location.href });
  useEffect(() => setOpen(false), [userId, location]);
  // Older pages are refreshed only while Activity is open: on close, keep
  // just the newest page so background polling is one small request.
  useEffect(() => {
    if (open || !userId) return;
    client.setQueryData<{ pages: unknown[]; pageParams: unknown[] }>(
      ["notifications", userId],
      (d) =>
        d && d.pages.length > 1
          ? { pages: d.pages.slice(0, 1), pageParams: d.pageParams.slice(0, 1) }
          : d,
    );
  }, [open, userId, client]);

  const list = notifications as NotificationWithContext[];
  // Count bundles, not raw rows, so 12 likes on one post is one badge tick;
  // unread rows older than what's loaded are added one each.
  const loadedUnreadRows = list.filter((n) => !n.read_at).length;
  const unreadKnown = unreadCount.data !== undefined && !unreadCount.isError;
  const olderUnread = unreadKnown ? Math.max(0, unreadCount.data! - loadedUnreadRows) : 0;
  const unread = unreadBundles(list) + olderUnread;

  const trigger = (
    <button
      ref={bellRef}
      type="button"
      onClick={isMobile ? () => setOpen(true) : undefined}
      aria-label={`Activity${unread ? `, ${unread} unread` : ""}`}
      aria-haspopup="dialog"
      className="tap-44 relative flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-accent"
    >
      <Bell className="size-5" />
      {unread > 0 && (
        <span className="absolute -right-1 -top-1 min-w-4 rounded-full bg-primary px-1 text-center text-[10px] font-semibold leading-4 text-primary-foreground">
          {unread > 9 ? "9+" : unread}
        </span>
      )}
    </button>
  );

  const panel = userId ? (
    <ActivityPanel
      key={userId}
      userId={userId}
      list={list}
      olderUnread={olderUnread}
      unreadKnown={unreadKnown}
      retryCount={() => void unreadCount.refetch()}
      more={hasNextPage ? { loading: isFetchingNextPage, load: () => void fetchNextPage() } : null}
      reachedLimit={reachedLimit}
      loading={isLoading}
      failed={!!error}
      retry={() => void refetch()}
      onClose={() => setOpen(false)}
      fullScreen={isMobile}
    />
  ) : null;

  if (isMobile) {
    return (
      <>
        {trigger}
        <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
          <DialogPrimitive.Portal>
            <DialogPrimitive.Content
              aria-describedby={undefined}
              // A tap on a toast (e.g. dismissing "All caught up") is not a
              // tap outside: it must neither close Activity nor reach it.
              onInteractOutside={keepOpenForToast}
              // Back to the bell when it closes (it isn't a Radix trigger).
              onCloseAutoFocus={(e) => {
                e.preventDefault();
                bellRef.current?.focus();
              }}
              className="fixed inset-0 z-[80] flex flex-col bg-background outline-none"
              style={{
                paddingTop: "env(safe-area-inset-top)",
                paddingBottom: "env(safe-area-inset-bottom)",
              }}
            >
              <DialogPrimitive.Title className="sr-only">Activity</DialogPrimitive.Title>
              {panel}
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        </DialogPrimitive.Root>
      </>
    );
  }
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={8}
        aria-label="Activity"
        onInteractOutside={keepOpenForToast}
        className="flex max-h-[min(80vh,620px)] w-[400px] max-w-[calc(100vw-1rem)] flex-col overflow-hidden rounded-2xl p-0 shadow-xl"
      >
        {panel}
      </PopoverContent>
    </Popover>
  );
}

function ActivityPanel({
  userId,
  list,
  olderUnread,
  unreadKnown,
  retryCount,
  more,
  reachedLimit,
  loading,
  failed,
  retry,
  onClose,
  fullScreen,
}: {
  userId: string;
  list: NotificationWithContext[];
  olderUnread: number;
  unreadKnown: boolean;
  retryCount: () => void;
  more: { loading: boolean; load: () => void } | null;
  reachedLimit: boolean;
  loading: boolean;
  failed: boolean;
  retry: () => void;
  onClose: () => void;
  fullScreen: boolean;
}) {
  const client = useQueryClient();
  const navigate = useNavigate();
  const [filter, setFilter] = useState<Filter>("all");
  const [marking, setMarking] = useState(false);
  const [markFailed, setMarkFailed] = useState(false);
  const [removing, setRemoving] = useState<Set<string>>(new Set());
  const [removeFailed, setRemoveFailed] = useState<string | null>(null);
  const [leaving, setLeaving] = useState<string | null>(null);
  const markAllRef = useRef<HTMLButtonElement>(null);
  // Writes that finish after this panel closed, sign-out or another account
  // signing in change nothing and show nothing.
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

  const groups = useMemo(() => groupNotifications(list), [list]);
  const unread = groups.filter((g) => !g.items[0]!.read_at).length;
  // Only offer category tabs that have something in them (All and Unread always show).
  const present = new Set(
    groups.flatMap((g) =>
      CATEGORIES.filter((c) => matchesFilter(g.items[0]!, c.id)).map((c) => c.id),
    ),
  );
  const tabs: { id: Filter; label: string; count?: number }[] = [
    { id: "all", label: "All" },
    { id: "unread", label: "Unread", count: unread },
    ...CATEGORIES.filter((c) => present.has(c.id) || filter === c.id),
  ];
  const shown = groups.filter((g) => matchesFilter(g.items[0]!, filter));
  const sections = sectionGroups(shown);

  /** Marks this member's unread items read (all of them, or just `ids`). Never throws. */
  async function markRead(ids?: string[]): Promise<boolean> {
    try {
      let query = supabase
        .from("notifications")
        .update({ read_at: new Date().toISOString() })
        .eq("user_id", userId)
        .is("read_at", null);
      if (ids) query = query.in("id", ids);
      const { error } = await query;
      if (error) return false;
      void client.invalidateQueries({ queryKey: ["notifications", userId] });
      return true;
    } catch {
      return false;
    }
  }
  async function markAll() {
    if (marking) return;
    setMarking(true);
    setMarkFailed(false);
    const ok = await markRead();
    if (!stillHere()) return;
    setMarking(false);
    if (ok) showSuccess("All caught up", "Everything is marked as read.");
    else {
      setMarkFailed(true);
      markAllRef.current?.focus();
    }
  }
  async function remove(key: string, ids: string[]) {
    setRemoving((s) => new Set(s).add(key));
    setRemoveFailed(null);
    let ok = false;
    try {
      const { error } = await supabase
        .from("notifications")
        .delete()
        .eq("user_id", userId)
        .in("id", ids);
      ok = !error;
    } catch {
      ok = false;
    }
    if (!stillHere()) return;
    if (ok) void client.invalidateQueries({ queryKey: ["notifications", userId] });
    else setRemoveFailed(key);
    setRemoving((s) => {
      const next = new Set(s);
      next.delete(key);
      return next;
    });
  }
  function openItem(href: string, ids: string[], unreadItem: boolean) {
    if (unreadItem) void markRead(ids);
    onClose();
    void navigate({ href });
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 items-center gap-x-1 border-b px-2 py-1.5">
        {fullScreen && (
          <DialogPrimitive.Close
            aria-label="Close activity"
            className="flex size-11 items-center justify-center rounded-full hover:bg-accent"
          >
            <ChevronLeft className="size-6" />
          </DialogPrimitive.Close>
        )}
        <h2
          className={`min-w-0 flex-1 truncate whitespace-nowrap text-lg font-bold ${fullScreen ? "" : "pl-2"}`}
        >
          Activity
        </h2>
        <button
          ref={markAllRef}
          type="button"
          onClick={markAll}
          // If we couldn't check for older unread items, still allow it.
          disabled={(unreadKnown && !unread && !olderUnread) || marking}
          className="inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-sm font-semibold text-primary hover:bg-accent disabled:text-muted-foreground disabled:hover:bg-transparent"
        >
          {marking ? (
            <Loader2 className="size-4 animate-spin motion-reduce:animate-none" />
          ) : (
            // Icon dropped on the narrowest phones so the row never wraps.
            <CheckCheck className="size-4 max-[359px]:hidden" />
          )}
          Mark all read
        </button>
        <Link
          to="/settings"
          onClick={onClose}
          aria-label="Notification settings"
          className="flex size-11 items-center justify-center rounded-full text-muted-foreground hover:bg-accent"
        >
          <Settings2 className="size-5" />
        </Link>
      </div>
      {markFailed && (
        <p
          role="alert"
          className="flex shrink-0 items-center justify-between gap-2 bg-destructive/10 px-4 py-2 text-sm text-destructive"
        >
          Couldn't mark them as read.
          <button type="button" onClick={markAll} className="min-h-11 px-2 font-semibold underline">
            Try again
          </button>
        </p>
      )}

      <div
        role="group"
        aria-label="Show"
        // shrink-0: in the desktop/tablet popover (fixed max height) the strip
        // was squeezed below the 44px buttons and clipped them.
        className="flex shrink-0 gap-2 overflow-x-auto border-b px-3 py-2 [&::-webkit-scrollbar]:hidden"
      >
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={filter === t.id}
            onClick={() => setFilter(t.id)}
            className={`inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full px-3.5 text-sm font-medium transition-colors ${
              filter === t.id
                ? "bg-foreground text-background"
                : "bg-muted text-foreground hover:bg-accent"
            }`}
          >
            {t.label}
            {!!t.count && <span className="tabular-nums opacity-80">{t.count}</span>}
          </button>
        ))}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {loading && (
          <ul aria-label="Loading activity" className="space-y-1 p-3">
            {[0, 1, 2, 3].map((i) => (
              <li
                key={i}
                className="flex animate-pulse items-center gap-3 py-2 motion-reduce:animate-none"
              >
                <span className="size-11 rounded-full bg-muted" />
                <span className="flex-1 space-y-2">
                  <span className="block h-3 w-3/4 rounded bg-muted" />
                  <span className="block h-2.5 w-1/4 rounded bg-muted" />
                </span>
              </li>
            ))}
          </ul>
        )}
        {failed && !loading && (
          <div role="alert" className="flex flex-col items-center gap-3 px-6 py-10 text-center">
            <p className="text-[15px]">Couldn't load your activity.</p>
            <button
              type="button"
              onClick={retry}
              className="min-h-11 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground"
            >
              Try again
            </button>
          </div>
        )}
        {!failed && !loading && shown.length === 0 && (
          <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-muted">
              <Bell className="size-6 text-muted-foreground" />
            </span>
            <p className="text-[15px] font-semibold">
              {filter === "unread" && !unreadKnown
                ? "No unread items in what's loaded"
                : filter === "unread" && olderUnread > 0
                  ? "Your unread items are further back"
                  : filter === "unread"
                    ? "You're all caught up"
                    : filter === "all"
                      ? "Nothing here yet"
                      : "Nothing in this section"}
            </p>
            {filter === "unread" && !unreadKnown ? (
              <p className="max-w-xs text-sm text-muted-foreground">
                We couldn't check for older unread items.{" "}
                <button
                  type="button"
                  onClick={retryCount}
                  className="min-h-11 font-semibold text-primary underline"
                >
                  Try again
                </button>
              </p>
            ) : (
              <p className="max-w-xs text-sm text-muted-foreground">
                Messages, offers, replies and updates about your cars will show here.
              </p>
            )}
          </div>
        )}
        {!loading &&
          sections.map((section) => (
            <section key={section.title} aria-label={section.title}>
              <h3 className="sticky top-0 z-10 bg-background/95 px-4 pb-1 pt-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground backdrop-blur">
                {section.title}
              </h3>
              <ul>
                {section.groups.map((group) => (
                  <ActivityRow
                    key={group.key}
                    group={group}
                    busy={removing.has(group.key)}
                    failed={removeFailed === group.key}
                    leaving={leaving === group.key}
                    setLeaving={setLeaving}
                    onOpen={openItem}
                    onMarkRead={(ids) => void markRead(ids)}
                    onRemove={() =>
                      remove(
                        group.key,
                        group.items.map((i) => i.id),
                      )
                    }
                  />
                ))}
              </ul>
            </section>
          ))}
        {!loading && !failed && list.length > 0 && (
          <div className="space-y-2 px-4 pb-4 pt-2 text-center">
            {olderUnread > 0 && (
              <p className="text-sm text-muted-foreground">
                {olderUnread} more unread {olderUnread === 1 ? "item is" : "items are"} further back
                {more ? "." : " than shown here."}
              </p>
            )}
            {more ? (
              <button
                type="button"
                onClick={more.load}
                disabled={more.loading}
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-muted px-5 text-sm font-semibold hover:bg-accent disabled:opacity-60"
              >
                {more.loading && (
                  <Loader2 className="size-4 animate-spin motion-reduce:animate-none" />
                )}
                Show older
              </button>
            ) : reachedLimit ? (
              <p className="text-xs text-muted-foreground">
                Showing your latest {list.length}. Older activity isn't shown here.
              </p>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}

function ActivityRow({
  group,
  busy,
  failed,
  leaving,
  setLeaving,
  onOpen,
  onMarkRead,
  onRemove,
}: {
  group: NotificationGroup<NotificationWithContext>;
  busy: boolean;
  failed: boolean;
  leaving: boolean;
  setLeaving: (key: string | null) => void;
  onOpen: (href: string, ids: string[], unread: boolean) => void;
  onMarkRead: (ids: string[]) => void;
  onRemove: () => void;
}) {
  const n = group.items[0]!;
  const ids = group.items.map((i) => i.id);
  const isUnread = !n.read_at;
  const { Icon, text } = notificationDetails(
    n,
    group.items.length > 1 ? actorSummary(group.items) : undefined,
  );
  const external = externalUpdateLink(n);
  const href = notificationHref(n);
  const showAvatar = !SYSTEM_KINDS.has(n.kind) && !!n.actor;
  const time = shortTime(n.created_at);
  const label = `${isUnread ? "Unread: " : ""}${text}${time ? `, ${time}` : ""}`;
  const rowClass =
    "flex min-h-16 min-w-0 flex-1 items-start gap-3 px-4 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring";

  return (
    <li className={`relative border-b last:border-b-0 ${isUnread ? "bg-primary/[0.06]" : ""}`}>
      <div className="flex items-center">
        {external ? (
          // Leaving RevMate always needs the confirm below: a plain button,
          // so a middle, modified or right click can't skip it.
          <button
            type="button"
            aria-label={label}
            aria-expanded={leaving}
            onClick={() => setLeaving(leaving ? null : group.key)}
            className={rowClass}
          >
            <span className="relative mt-0.5 shrink-0">
              {showAvatar ? (
                <Avatar
                  photoUrl={n.actor?.avatar_url}
                  fallback={n.actor?.username ?? "?"}
                  className="size-11"
                />
              ) : (
                <span className="flex size-11 items-center justify-center rounded-full bg-muted">
                  <Icon className="size-5" />
                </span>
              )}
              {showAvatar && (
                <span className="absolute -bottom-0.5 -right-0.5 flex size-5 items-center justify-center rounded-full border-2 border-background bg-muted">
                  <Icon className="size-3" />
                </span>
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span
                className={`block break-words text-[15px] leading-snug ${isUnread ? "font-semibold" : ""}`}
              >
                {text}
              </span>
              <span className="mt-0.5 block text-[13px] text-muted-foreground">
                {time}
                {external && " · opens outside RevMate"}
              </span>
            </span>
            {isUnread && (
              <span aria-hidden className="mt-2 size-2.5 shrink-0 rounded-full bg-primary" />
            )}
          </button>
        ) : (
          <a
            href={href}
            aria-label={label}
            onClick={(e) => {
              // New tab/window: let the browser do it, and count it as opened.
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                if (isUnread) onMarkRead(ids);
                return;
              }
              e.preventDefault();
              onOpen(href, ids, isUnread);
            }}
            className={rowClass}
          >
            <span className="relative mt-0.5 shrink-0">
              {showAvatar ? (
                <Avatar
                  photoUrl={n.actor?.avatar_url}
                  fallback={n.actor?.username ?? "?"}
                  className="size-11"
                />
              ) : (
                <span className="flex size-11 items-center justify-center rounded-full bg-muted">
                  <Icon className="size-5" />
                </span>
              )}
              {showAvatar && (
                <span className="absolute -bottom-0.5 -right-0.5 flex size-5 items-center justify-center rounded-full border-2 border-background bg-muted">
                  <Icon className="size-3" />
                </span>
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span
                className={`block break-words text-[15px] leading-snug ${isUnread ? "font-semibold" : ""}`}
              >
                {text}
              </span>
              <span className="mt-0.5 block text-[13px] text-muted-foreground">
                {time}
                {external && " · opens outside RevMate"}
              </span>
            </span>
            {isUnread && (
              <span aria-hidden className="mt-2 size-2.5 shrink-0 rounded-full bg-primary" />
            )}
          </a>
        )}
        <button
          type="button"
          onClick={onRemove}
          disabled={busy}
          aria-label={`Clear: ${text}`}
          className="mr-1 flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-accent disabled:opacity-50"
        >
          {busy ? (
            <Loader2 className="size-4 animate-spin motion-reduce:animate-none" />
          ) : (
            <X className="size-4" />
          )}
        </button>
      </div>
      {failed && (
        <p role="alert" className="flex items-center gap-2 px-4 pb-2 text-sm text-destructive">
          Couldn't clear this.
          <button type="button" onClick={onRemove} className="min-h-11 font-semibold underline">
            Try again
          </button>
        </p>
      )}
      {external && leaving && (
        <div className="mx-4 mb-3 rounded-xl bg-muted p-3 text-sm">
          <p>This opens {external.host}, outside RevMate.</p>
          <div className="mt-2 flex gap-2">
            <a
              href={external.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                // Read once they've chosen to open it.
                if (isUnread) onMarkRead(ids);
                setLeaving(null);
              }}
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg bg-primary px-3 font-semibold text-primary-foreground"
            >
              Open <ExternalLink className="size-4" />
            </a>
            <button
              type="button"
              onClick={() => setLeaving(null)}
              className="min-h-11 flex-1 rounded-lg bg-background px-3 font-semibold"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </li>
  );
}
