import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { format, isSameDay, isSameYear, isToday, isYesterday } from "date-fns";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ArrowUp, BadgeCheck, ChevronLeft, ExternalLink, Info, Loader2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/hooks/useAuth";
import { unreadMessagesKey } from "@/hooks/useUnreadMessages";
import { AGE_LIMITS, useOldEnough } from "@/lib/legal";
import { AgeLimitNotice } from "@/components/AgeLimitNotice";
import { TeamAvatar } from "@/components/TeamAvatar";
import {
  fetchMyTeamMessages,
  fetchTeamGroupMuted,
  markTeamRead,
  replyToTeam,
  setTeamGroupMuted,
  teamLinkLabel,
} from "@/lib/teamInbox";

// The member's private chat with RevMate Team. Static path, so it never
// clashes with a member's username (usernames can't contain "-").
export const Route = createFileRoute("/messages/revmate-team")({
  head: () => ({
    meta: [{ name: "robots", content: "noindex, nofollow" }, { title: "RevMate Team — RevMate" }],
  }),
  component: TeamChatPage,
});

const MINE_BUBBLE =
  "bg-gradient-to-br from-[#0a84ff] to-[#5e5ce6] text-white dark:shadow-[0_0_18px_-8px_rgba(10,132,255,0.8)]";

function dayLabel(date: Date) {
  if (isToday(date)) return "Today";
  if (isYesterday(date)) return "Yesterday";
  return format(date, isSameYear(date, new Date()) ? "EEE d MMM" : "d MMM yyyy");
}

function TeamChatPage() {
  const oldEnough = useOldEnough(AGE_LIMITS.messages);
  if (!oldEnough) return <AgeLimitNotice years={AGE_LIMITS.messages} feature="Messaging" />;
  return <TeamChat />;
}

function TeamChat() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const viewport = useRef<HTMLDivElement>(null);

  const { data: messages, isLoading } = useQuery({
    queryKey: ["team-chat", user?.id],
    enabled: !!user,
    queryFn: fetchMyTeamMessages,
    refetchInterval: 15_000,
  });
  const { data: muted } = useQuery({
    queryKey: ["team-chat-muted", user?.id],
    enabled: !!user,
    queryFn: fetchTeamGroupMuted,
  });

  const unreadFromTeam = (messages ?? []).some((m) => m.from_team && !m.read_at);
  useEffect(() => {
    if (!user || !unreadFromTeam) return;
    void markTeamRead()
      .then(() => queryClient.invalidateQueries({ queryKey: unreadMessagesKey(user.id) }))
      .catch(() => undefined);
  }, [queryClient, unreadFromTeam, user]);

  useEffect(() => {
    viewport.current?.scrollTo({ top: viewport.current.scrollHeight });
  }, [messages?.length]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const text = body.trim();
    if (!text || sending) return;
    setSending(true);
    try {
      await replyToTeam(text);
      setBody("");
      await queryClient.invalidateQueries({ queryKey: ["team-chat", user?.id] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't send. Please try again.");
    } finally {
      setSending(false);
    }
  }

  async function toggleMute(next: boolean) {
    try {
      await setTeamGroupMuted(next);
      queryClient.setQueryData(["team-chat-muted", user?.id], next);
      toast.success(next ? "Group messages muted" : "Group messages back on");
    } catch {
      toast.error("Couldn't change that. Please try again.");
    }
  }

  return (
    <div className="fixed inset-x-0 top-0 z-50 flex h-[100dvh] min-h-0 flex-col overflow-hidden bg-background md:static md:z-auto md:mx-auto md:h-[calc(100dvh-4.5rem)] md:max-w-2xl md:border-x md:border-border">
      <header className="relative z-10 flex shrink-0 items-center gap-1.5 border-b border-black/[0.06] bg-background/80 px-1.5 pb-2 pt-[calc(0.5rem+env(safe-area-inset-top))] backdrop-blur-xl backdrop-saturate-150 dark:border-white/[0.08] md:px-3 md:py-2.5">
        <Link
          to="/messages"
          aria-label="Back to messages"
          className="flex size-10 shrink-0 items-center justify-center rounded-full hover:bg-accent"
        >
          <ChevronLeft className="size-7 text-[#0a84ff]" strokeWidth={2.25} />
        </Link>
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <TeamAvatar />
          <span className="min-w-0">
            <span className="flex items-center gap-1 text-[16px] font-semibold leading-tight">
              RevMate Team
              <BadgeCheck className="size-4 text-[#0a84ff]" aria-label="Official" />
            </span>
            <span className="text-xs text-muted-foreground">
              Official · we usually reply in a day
            </span>
          </span>
        </div>
        {user && (
          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label="Chat options"
              className="flex size-10 shrink-0 items-center justify-center rounded-full hover:bg-accent"
            >
              <Info className="size-[22px] text-[#0a84ff]" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64">
              <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
                Messages written just to you always arrive.
              </DropdownMenuLabel>
              <DropdownMenuCheckboxItem
                checked={!!muted}
                onCheckedChange={(v) => void toggleMute(v === true)}
              >
                Mute group messages
              </DropdownMenuCheckboxItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </header>

      <div
        ref={viewport}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-4 pt-2 sm:px-5"
      >
        {!user && (
          <p className="py-10 text-center text-sm text-muted-foreground">
            <Link to="/login" search={{ redirect: "/messages/revmate-team" }} className="underline">
              Log in
            </Link>{" "}
            to chat with RevMate Team.
          </p>
        )}
        {user && isLoading && (
          <div className="flex justify-center py-10">
            <Loader2 className="size-6 animate-spin text-muted-foreground" />
          </div>
        )}
        {user && !isLoading && !messages?.length && (
          <div className="flex min-h-64 flex-col items-center justify-center px-6 text-center">
            <TeamAvatar className="size-20" />
            <p className="mt-3 text-lg font-semibold">Talk to RevMate Team</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Questions, ideas or something not working? Send us a message. Only the RevMate team
              can read it.
            </p>
          </div>
        )}
        {messages?.map((m, i) => {
          const prev = messages[i - 1];
          const next = messages[i + 1];
          const at = new Date(m.created_at);
          const startsDay = !prev || !isSameDay(new Date(prev.created_at), at);
          const startsGroup = startsDay || prev?.from_team !== m.from_team;
          const endsGroup =
            !next || next.from_team !== m.from_team || !isSameDay(new Date(next.created_at), at);
          const mine = !m.from_team;
          return (
            <div key={m.id}>
              {startsDay && (
                <p
                  className={`mb-2 text-center text-[12px] font-medium text-muted-foreground ${i === 0 ? "mt-2" : "mt-5"}`}
                >
                  {dayLabel(at)} at {format(at, "HH:mm")}
                </p>
              )}
              <div
                className={`flex gap-2 ${startsGroup ? "mt-3" : "mt-[3px]"} ${mine ? "justify-end" : "justify-start"}`}
              >
                {!mine && (
                  <div className="w-7 shrink-0 self-end">
                    {endsGroup && <TeamAvatar className="size-7" />}
                  </div>
                )}
                <div className={`flex max-w-[78%] flex-col ${mine ? "items-end" : "items-start"}`}>
                  <div
                    className={`rounded-[1.375rem] px-3.5 py-2 text-[16px] leading-[1.35] ${
                      mine ? MINE_BUBBLE : "bg-black/[0.06] text-foreground dark:bg-white/[0.11]"
                    }`}
                  >
                    <p className="whitespace-pre-wrap break-words">{m.body}</p>
                    {m.link && (
                      <a
                        href={m.link}
                        className="mt-2 inline-flex min-h-10 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground"
                      >
                        {teamLinkLabel(m.link)} <ExternalLink className="size-3.5" aria-hidden />
                      </a>
                    )}
                  </div>
                  {endsGroup && (
                    <span className="mt-1 px-1.5 text-[11px] text-muted-foreground">
                      {format(at, "HH:mm")}
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {user && (
        <form
          onSubmit={send}
          className="shrink-0 border-t border-black/[0.06] bg-background/80 px-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] pt-2 backdrop-blur-xl backdrop-saturate-150 dark:border-white/[0.08] md:px-4 md:pb-3 md:pt-2.5"
        >
          <div className="flex items-end gap-1.5">
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  e.currentTarget.form?.requestSubmit();
                }
              }}
              rows={1}
              maxLength={2000}
              placeholder="Message RevMate Team…"
              aria-label="Message RevMate Team"
              className="max-h-32 min-h-10 min-w-0 flex-1 resize-none rounded-[1.25rem] border border-transparent bg-black/[0.05] px-4 py-2 text-base leading-6 shadow-none! outline-none placeholder:text-muted-foreground focus:border-transparent dark:bg-white/[0.09]"
            />
            <button
              type="submit"
              disabled={sending || !body.trim()}
              aria-label="Send message"
              className={`flex size-10 shrink-0 items-center justify-center rounded-full transition-all disabled:opacity-40 ${body.trim() ? MINE_BUBBLE : "bg-black/[0.05] text-muted-foreground dark:bg-white/[0.09]"}`}
            >
              {sending ? (
                <Loader2 className="size-5 animate-spin" />
              ) : (
                <ArrowUp className="size-5" strokeWidth={2.5} />
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
