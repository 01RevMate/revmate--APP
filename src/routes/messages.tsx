import { LoadProblem } from "@/components/LoadProblem";
import { loadFailed } from "@/lib/loadState";
import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { BadgeCheck, BellOff, MessageCircle, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { AGE_LIMITS, useOldEnough } from "@/lib/legal";
import { AgeLimitNotice } from "@/components/AgeLimitNotice";
import { fetchConversations } from "@/lib/messages";
import { supabase } from "@/integrations/supabase/client";
import { Avatar } from "@/components/Avatar";
import { displayUsernameWithoutAt } from "@/lib/usernames";
import { TeamAvatar } from "@/components/TeamAvatar";
import { fetchMyTeamMessages } from "@/lib/teamInbox";

export const Route = createFileRoute("/messages")({
  head: () => ({
    meta: [
      { name: "robots", content: "noindex, nofollow" },
      { title: "Messages — RevMate" },
      {
        name: "description",
        content: "Read and reply to private RevMate conversations with other members.",
      },
      { property: "og:title", content: "Messages — RevMate" },
      {
        property: "og:description",
        content: "Read and reply to private RevMate conversations with other members.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MessagesRoute,
});

/** "now", "5m", "3h", "2d", then a date — fits a phone-width row. */
function shortAgo(date: Date) {
  const mins = Math.floor((Date.now() - date.getTime()) / 60_000);
  if (mins < 1) return "now";
  if (mins < 60) return `${mins}m`;
  if (mins < 24 * 60) return `${Math.floor(mins / 60)}h`;
  if (mins < 7 * 24 * 60) return `${Math.floor(mins / 1440)}d`;
  return format(date, "d MMM");
}

function MessagesRoute() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  return pathname === "/messages" || pathname === "/messages/" ? <MessagesPage /> : <Outlet />;
}

function MessagesPage() {
  const oldEnough = useOldEnough(AGE_LIMITS.messages);
  if (!oldEnough) return <AgeLimitNotice years={AGE_LIMITS.messages} feature="Messaging" />;
  return <MessagesPageContent />;
}

function MessagesPageContent() {
  const { user, loading } = useAuth();
  const queryClient = useQueryClient();

  const {
    data: conversations,
    isLoading,
    refetch,
    isError: chatsError,
    isPending: chatsPending,
    fetchStatus: chatsFetchStatus,
  } = useQuery({
    queryKey: ["conversations", user?.id],
    enabled: !!user,
    queryFn: () => fetchConversations(user!.id),
    refetchInterval: 10000,
  });

  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel(`conversation-list:${user.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "messages" }, () =>
        queryClient.invalidateQueries({ queryKey: ["conversations", user.id] }),
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [queryClient, user]);

  const { data: teamMessages } = useQuery({
    queryKey: ["team-chat", user?.id],
    enabled: !!user,
    queryFn: fetchMyTeamMessages,
    refetchInterval: 30_000,
  });

  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase().replace(/^@/, "");
  const shown = query
    ? conversations?.filter((c) => c.otherUser.username.toLowerCase().includes(query))
    : conversations;

  return (
    <div className="mx-auto max-w-2xl px-4 pb-6 pt-3 sm:py-10">
      <h1 className="text-[2rem] font-bold leading-tight tracking-tight">Chats</h1>

      {user && !!conversations?.length && (
        <label className="mt-3 flex h-10 items-center gap-2 rounded-xl bg-black/[0.05] px-3 text-muted-foreground focus-within:ring-2 focus-within:ring-primary/20 dark:bg-white/[0.08]">
          <Search className="size-4 shrink-0" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search"
            aria-label="Search chats"
            className="min-w-0 flex-1 border-0 bg-transparent text-[16px] text-foreground shadow-none! outline-none placeholder:text-muted-foreground sm:text-sm"
          />
        </label>
      )}

      {user && teamMessages && !query && <TeamChatRow messages={teamMessages} />}

      {!loading && !user && (
        <div className="mt-10 flex flex-col items-center gap-3 px-6 text-center">
          <span className="flex size-16 items-center justify-center rounded-full bg-black/[0.05] dark:bg-white/[0.08]">
            <MessageCircle className="size-7 text-muted-foreground" />
          </span>
          <p className="text-lg font-semibold">Your chats live here</p>
          <p className="text-sm text-muted-foreground">
            Sign in to see your conversations and message other members.
          </p>
          <div className="mt-2 flex gap-2">
            <Link
              to="/signup"
              className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
            >
              Sign up
            </Link>
            <Link
              to="/login"
              className="rounded-full bg-black/[0.05] px-5 py-2.5 text-sm font-semibold hover:bg-black/10 dark:bg-white/[0.08] dark:hover:bg-white/15"
            >
              Log in
            </Link>
          </div>
        </div>
      )}

      {user && isLoading && (
        <ul className="mt-4 space-y-1" aria-label="Loading chats">
          {[0, 1, 2, 3].map((i) => (
            <li key={i} className="flex items-center gap-3 px-1 py-2.5">
              <span className="size-14 shrink-0 animate-pulse rounded-full bg-muted" />
              <span className="flex-1 space-y-2">
                <span className="block h-3.5 w-32 animate-pulse rounded-full bg-muted" />
                <span className="block h-3 w-48 animate-pulse rounded-full bg-muted" />
              </span>
            </li>
          ))}
        </ul>
      )}

      {user &&
        !conversations &&
        loadFailed({
          isError: chatsError,
          isPending: chatsPending,
          fetchStatus: chatsFetchStatus,
        }) && <LoadProblem what="your chats" onRetry={refetch} />}

      {user && !isLoading && conversations?.length === 0 && !teamMessages?.length && (
        <div className="mt-10 flex flex-col items-center gap-3 px-6 text-center">
          <span className="flex size-16 items-center justify-center rounded-full bg-black/[0.05] dark:bg-white/[0.08]">
            <MessageCircle className="size-7 text-muted-foreground" />
          </span>
          <p className="text-lg font-semibold">No chats yet</p>
          <p className="text-sm text-muted-foreground">
            Message a seller from their advert, or anyone from their profile.
          </p>
          <Link
            to="/marketplace"
            className="mt-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
          >
            Browse Buy & Sell
          </Link>
        </div>
      )}

      {user && !!conversations?.length && shown?.length === 0 && (
        <p className="mt-8 text-center text-sm text-muted-foreground">
          No chats match “{search.trim()}”.
        </p>
      )}

      {user && !!shown?.length && (
        <ul className="-mx-2 mt-3">
          {shown.map((c) => {
            const unread = c.unreadCount > 0;
            return (
              <li key={c.id}>
                <Link
                  to="/messages/$username"
                  params={{ username: c.otherUser.username }}
                  className="flex items-center gap-3 rounded-2xl px-2 py-2.5 transition-colors hover:bg-black/[0.04] active:bg-black/[0.06] dark:hover:bg-white/[0.05] dark:active:bg-white/[0.08]"
                >
                  <Avatar
                    photoUrl={c.otherUser.avatar_url}
                    fallback={c.otherUser.username}
                    className="size-14 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p
                      className={`flex items-center gap-1.5 text-[16px] leading-tight ${unread ? "font-bold" : "font-medium"}`}
                    >
                      <span className="truncate">
                        {displayUsernameWithoutAt(c.otherUser.username)}
                      </span>
                      {c.muted && (
                        <BellOff
                          aria-label="Muted"
                          className="size-3.5 shrink-0 text-muted-foreground"
                        />
                      )}
                    </p>
                    {c.lastMessage && (
                      <p
                        className={`mt-1 flex min-w-0 items-center gap-1 text-[14px] leading-tight ${unread ? "font-semibold text-foreground" : "text-muted-foreground"}`}
                      >
                        <span className="truncate">
                          {c.lastMessage.sender_id === user?.id ? "You: " : ""}
                          {c.lastMessage.body ||
                            (c.lastMessage.image_path ? "Sent a photo" : "Message")}
                        </span>
                        <span aria-hidden className="shrink-0">
                          ·
                        </span>
                        <span className="shrink-0">
                          {shortAgo(new Date(c.lastMessage.created_at))}
                        </span>
                      </p>
                    )}
                  </div>
                  {unread && (
                    <span
                      className="size-3 shrink-0 rounded-full bg-[#0a84ff] dark:shadow-[0_0_10px_rgba(10,132,255,0.7)]"
                      aria-label={`${c.unreadCount} unread`}
                    />
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** RevMate Team, pinned at the top of Chats once the Team inbox is set up. */
function TeamChatRow({
  messages,
}: {
  messages: NonNullable<Awaited<ReturnType<typeof fetchMyTeamMessages>>>;
}) {
  const last = messages[messages.length - 1];
  const unread = messages.filter((m) => m.from_team && !m.read_at).length;
  return (
    <Link
      to="/messages/revmate-team"
      className="-mx-2 mt-3 flex items-center gap-3 rounded-2xl px-2 py-2.5 transition-colors hover:bg-black/[0.04] active:bg-black/[0.06] dark:hover:bg-white/[0.05] dark:active:bg-white/[0.08]"
    >
      <TeamAvatar className="size-14" />
      <div className="min-w-0 flex-1">
        <p
          className={`flex items-center gap-1 text-[16px] leading-tight ${unread ? "font-bold" : "font-medium"}`}
        >
          RevMate Team
          <BadgeCheck className="size-4 shrink-0 text-[#0a84ff]" aria-label="Official" />
        </p>
        <p
          className={`mt-1 flex min-w-0 items-center gap-1 text-[14px] leading-tight ${unread ? "font-semibold text-foreground" : "text-muted-foreground"}`}
        >
          <span className="truncate">
            {last
              ? `${last.from_team ? "" : "You: "}${last.body}`
              : "Questions or ideas? Message us"}
          </span>
          {last && (
            <>
              <span aria-hidden className="shrink-0">
                ·
              </span>
              <span className="shrink-0">{shortAgo(new Date(last.created_at))}</span>
            </>
          )}
        </p>
      </div>
      {unread > 0 && (
        <span
          className="size-3 shrink-0 rounded-full bg-[#0a84ff] dark:shadow-[0_0_10px_rgba(10,132,255,0.7)]"
          aria-label={`${unread} unread`}
        />
      )}
    </Link>
  );
}
