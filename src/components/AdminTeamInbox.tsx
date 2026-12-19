import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { ArrowLeft, ArrowUp, Loader2, Send, Users, UserRound } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Avatar } from "@/components/Avatar";
import { displayUsername } from "@/lib/usernames";
import {
  audienceLabel,
  cleanTeamLink,
  countTeamAudience,
  fetchRecentBroadcasts,
  fetchTeamInbox,
  fetchTeamThread,
  sendTeamDirect,
  sendTeamGroup,
  TEAM_AUDIENCES,
  TEAM_LINK_PRESETS,
  teamLinkLabel,
  teamInboxMissing,
  type TeamAudience,
  type TeamThreadSummary,
} from "@/lib/teamInbox";

// Admin → Team inbox: message one member or a group as "RevMate Team", and
// read and answer members' replies. Members see "RevMate Team", never you.

const input =
  "w-full rounded-xl border border-input bg-background px-3 py-2.5 text-[16px] sm:text-sm";

export function AdminTeamInbox() {
  const [tab, setTab] = useState<"chats" | "send">("chats");
  const [openThread, setOpenThread] = useState<TeamThreadSummary | null>(null);
  const inbox = useQuery({
    queryKey: ["admin", "team-inbox"],
    queryFn: fetchTeamInbox,
    refetchInterval: 20_000,
    retry: false,
  });

  if (inbox.error && teamInboxMissing(inbox.error)) {
    return (
      <section className="mt-6 rounded-2xl bg-muted/60 p-4 text-sm">
        <p className="font-semibold">Team inbox isn't switched on yet</p>
        <p className="mt-1 text-muted-foreground">
          Run <strong>sql-to-run/54_team_inbox.sql</strong> in Lovable Cloud → Database → SQL
          editor, then come back here.
        </p>
      </section>
    );
  }

  if (openThread) return <AdminTeamThread thread={openThread} onBack={() => setOpenThread(null)} />;

  const unread = (inbox.data ?? []).reduce((n, t) => n + t.unread, 0);
  return (
    <section className="mt-6 max-w-2xl">
      <h2 className="text-lg font-semibold">Team inbox</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Message members as <strong>RevMate Team</strong>. They see a verified RevMate chat, never
        your name, and can reply. Members under 16 can't get messages.
      </p>

      <div className="mt-4 flex gap-1 rounded-full bg-muted p-1" role="tablist">
        {(
          [
            ["chats", `Chats${unread ? ` (${unread})` : ""}`],
            ["send", "New message"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`min-h-10 flex-1 rounded-full px-3 text-sm font-semibold transition-colors ${tab === id ? "bg-background shadow-sm" : "text-muted-foreground"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "chats" ? (
        <div className="mt-4">
          {inbox.isLoading && <Loader2 className="mx-auto size-6 animate-spin" />}
          {inbox.data?.length === 0 && (
            <p className="rounded-2xl bg-muted/60 p-4 text-sm text-muted-foreground">
              No chats yet. Replies to group messages and anything you send one member show here.
            </p>
          )}
          <ul className="-mx-2">
            {inbox.data?.map((t) => (
              <li key={t.member_id}>
                <button
                  type="button"
                  onClick={() => setOpenThread(t)}
                  className="flex w-full items-center gap-3 rounded-2xl px-2 py-2.5 text-left hover:bg-muted/60"
                >
                  <Avatar photoUrl={t.avatar_url} fallback={t.username} className="size-12" />
                  <span className="min-w-0 flex-1">
                    <span className={`block truncate ${t.unread ? "font-bold" : "font-medium"}`}>
                      {displayUsername(t.username)}
                    </span>
                    <span
                      className={`block truncate text-sm ${t.unread ? "font-semibold" : "text-muted-foreground"}`}
                    >
                      {t.last_from_team ? "Team: " : ""}
                      {t.last_body}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {format(new Date(t.last_at), "d MMM")}
                  </span>
                  {t.unread > 0 && (
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[#0a84ff] text-xs font-bold text-white">
                      {t.unread}
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <TeamComposer onSent={() => setTab("chats")} />
      )}
    </section>
  );
}

function TeamComposer({ onSent }: { onSent: () => void }) {
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<"group" | "one">("group");
  const [audience, setAudience] = useState<TeamAudience>("not_posted");
  const [make, setMake] = useState("");
  const [username, setUsername] = useState("");
  const [body, setBody] = useState("");
  const [link, setLink] = useState("");
  const [customLink, setCustomLink] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [sending, setSending] = useState(false);

  const makeValue = audience === "make" ? make.trim() || null : null;
  const [debouncedMake, setDebouncedMake] = useState(makeValue);
  useEffect(() => {
    const t = setTimeout(() => setDebouncedMake(makeValue), 400);
    return () => clearTimeout(t);
  }, [makeValue]);

  const count = useQuery({
    queryKey: ["admin", "team-audience", audience, debouncedMake],
    enabled: mode === "group" && (audience !== "make" || !!debouncedMake),
    queryFn: () => countTeamAudience(audience, debouncedMake),
    retry: false,
  });
  const recent = useQuery({
    queryKey: ["admin", "team-broadcasts"],
    queryFn: fetchRecentBroadcasts,
    retry: false,
  });

  const cleanLink = cleanTeamLink(link);
  const ready =
    body.trim().length >= 2 &&
    cleanLink !== "invalid" &&
    (mode === "one" ? username.trim().length >= 3 : audience !== "make" || !!makeValue);

  async function send() {
    if (!ready || sending || cleanLink === "invalid") return;
    setSending(true);
    try {
      if (mode === "group") {
        const sent = await sendTeamGroup(audience, body.trim(), cleanLink, makeValue);
        toast.success(`Sent to ${sent} member${sent === 1 ? "" : "s"}`);
      } else {
        await sendTeamDirect(username.trim(), body.trim(), cleanLink);
        toast.success(`Sent to ${displayUsername(username.trim().replace(/^@?/, "@"))}`);
      }
      setBody("");
      setLink("");
      setCustomLink(false);
      setUsername("");
      await queryClient.invalidateQueries({ queryKey: ["admin"] });
      onSent();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't send");
    } finally {
      setSending(false);
      setConfirming(false);
    }
  }

  return (
    <div className="mt-4 space-y-4">
      <div className="grid grid-cols-2 gap-2">
        {(
          [
            ["group", "A group", Users],
            ["one", "One member", UserRound],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            aria-pressed={mode === id}
            onClick={() => setMode(id)}
            className={`flex min-h-12 items-center justify-center gap-2 rounded-2xl border text-sm font-semibold ${mode === id ? "border-primary bg-primary/10" : "border-border"}`}
          >
            <Icon className="size-4" aria-hidden /> {label}
          </button>
        ))}
      </div>

      {mode === "group" ? (
        <div>
          <p className="text-sm font-semibold">Who should get it?</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {TEAM_AUDIENCES.map((a) => (
              <button
                key={a.id}
                type="button"
                aria-pressed={audience === a.id}
                title={a.hint}
                onClick={() => setAudience(a.id)}
                className={`min-h-10 rounded-full px-3.5 text-sm font-medium ${audience === a.id ? "bg-foreground text-background" : "bg-muted"}`}
              >
                {a.label}
              </button>
            ))}
          </div>
          {audience === "make" && (
            <input
              value={make}
              onChange={(e) => setMake(e.target.value)}
              placeholder="Make, e.g. BMW"
              aria-label="Car make"
              className={`${input} mt-2`}
            />
          )}
          <p className="mt-2 text-sm text-muted-foreground" aria-live="polite">
            {TEAM_AUDIENCES.find((a) => a.id === audience)?.hint}
            {count.data != null && (
              <>
                {" · "}
                <strong className="text-foreground">
                  {count.data} member{count.data === 1 ? "" : "s"}
                </strong>
              </>
            )}
          </p>
        </div>
      ) : (
        <label className="block">
          <span className="text-sm font-semibold">Username</span>
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="@username"
            autoCapitalize="none"
            autoCorrect="off"
            className={`${input} mt-1.5`}
          />
        </label>
      )}

      <label className="block">
        <span className="text-sm font-semibold">Message</span>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={5}
          maxLength={2000}
          placeholder={
            mode === "group"
              ? "e.g. Hi from RevMate! Got a car to sell or swap? It's free and takes 2 minutes."
              : "Hi! Just checking everything's working for you…"
          }
          className={`${input} mt-1.5 resize-none`}
        />
        <span className="mt-1 block text-right text-xs text-muted-foreground">
          {body.length}/2000
        </span>
      </label>

      <div>
        <p className="text-sm font-semibold">Add a button (optional)</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {[{ label: "No button", link: "" }, ...TEAM_LINK_PRESETS].map((p) => (
            <button
              key={p.label}
              type="button"
              aria-pressed={!customLink && link === p.link}
              onClick={() => {
                setCustomLink(false);
                setLink(p.link);
              }}
              className={`min-h-10 rounded-full px-3.5 text-sm font-medium ${!customLink && link === p.link ? "bg-foreground text-background" : "bg-muted"}`}
            >
              {p.label}
            </button>
          ))}
          <button
            type="button"
            aria-pressed={customLink}
            onClick={() => {
              setCustomLink(true);
              setLink("");
            }}
            className={`min-h-10 rounded-full px-3.5 text-sm font-medium ${customLink ? "bg-foreground text-background" : "bg-muted"}`}
          >
            Other page…
          </button>
        </div>
        {customLink && (
          <input
            value={link}
            onChange={(e) => setLink(e.target.value)}
            placeholder="/u/username or /cars/bmw"
            aria-label="Page the button opens"
            autoCapitalize="none"
            className={`${input} mt-2`}
          />
        )}
        <p
          className={`mt-1.5 text-xs ${cleanLink === "invalid" ? "text-destructive" : "text-muted-foreground"}`}
        >
          {cleanLink === "invalid"
            ? "Use a RevMate page, like /swaps or /meets."
            : cleanLink
              ? `Members see a "${teamLinkLabel(cleanLink)}" button.`
              : "No button under your message."}
        </p>
      </div>

      <button
        type="button"
        disabled={!ready || sending}
        onClick={() => (mode === "group" ? setConfirming(true) : void send())}
        className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-primary text-base font-bold text-primary-foreground disabled:opacity-50"
      >
        {sending ? <Loader2 className="size-5 animate-spin" /> : <Send className="size-5" />}
        {mode === "group"
          ? `Send to ${count.data != null ? `${count.data} member${count.data === 1 ? "" : "s"}` : "group"}`
          : "Send"}
      </button>
      <p className="text-center text-xs text-muted-foreground">
        Members get it in Chats from RevMate Team, plus a bell notification. Up to 5 group messages
        a day; members can mute group messages.
      </p>

      {!!recent.data?.length && (
        <div>
          <h3 className="mt-6 text-sm font-semibold">Recent group messages</h3>
          <ul className="mt-2 space-y-2">
            {recent.data.map((b) => (
              <li key={b.id} className="rounded-xl border border-border p-3 text-sm">
                <p className="line-clamp-2">{b.body}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {format(new Date(b.created_at), "d MMM HH:mm")} ·{" "}
                  {audienceLabel(b.audience, b.make)} · {b.recipients} sent · {b.replies} replied
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Send to {count.data ?? "these"} member{count.data === 1 ? "" : "s"}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {audienceLabel(audience, makeValue)} will get this from RevMate Team. You can't unsend
              it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => void send()}>Send</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function AdminTeamThread({ thread, onBack }: { thread: TeamThreadSummary; onBack: () => void }) {
  const queryClient = useQueryClient();
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const messages = useQuery({
    queryKey: ["admin", "team-thread", thread.member_id],
    queryFn: () => fetchTeamThread(thread.member_id),
    refetchInterval: 15_000,
  });

  async function reply(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim() || sending) return;
    setSending(true);
    try {
      await sendTeamDirect(thread.username, body.trim(), null);
      setBody("");
      await queryClient.invalidateQueries({ queryKey: ["admin"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't send");
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="mt-6 max-w-2xl">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-[#0a84ff]"
      >
        <ArrowLeft className="size-4" /> Team inbox
      </button>
      <div className="mt-2 flex items-center gap-3">
        <Avatar photoUrl={thread.avatar_url} fallback={thread.username} className="size-10" />
        <a href={`/u/${thread.username.replace(/^@/, "")}`} className="font-semibold underline">
          {displayUsername(thread.username)}
        </a>
      </div>
      <ul className="mt-4 space-y-2">
        {messages.data?.map((m) => (
          <li key={m.id} className={`flex ${m.from_team ? "justify-end" : "justify-start"}`}>
            <div className="max-w-[80%]">
              <p
                className={`whitespace-pre-wrap break-words rounded-[1.25rem] px-3.5 py-2 text-[15px] ${m.from_team ? "bg-gradient-to-br from-[#0a84ff] to-[#5e5ce6] text-white" : "bg-muted"}`}
              >
                {m.body}
              </p>
              <p
                className={`mt-0.5 px-1.5 text-[11px] text-muted-foreground ${m.from_team ? "text-right" : ""}`}
              >
                {format(new Date(m.created_at), "d MMM HH:mm")}
                {m.from_team && m.sender_username ? ` · ${displayUsername(m.sender_username)}` : ""}
                {m.link ? ` · button: ${teamLinkLabel(m.link)}` : ""}
              </p>
            </div>
          </li>
        ))}
      </ul>
      <form onSubmit={reply} className="mt-4 flex items-end gap-2">
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={2}
          maxLength={2000}
          placeholder="Reply as RevMate Team…"
          aria-label="Reply as RevMate Team"
          className={`${input} min-w-0 flex-1 resize-none`}
        />
        <button
          type="submit"
          disabled={!body.trim() || sending}
          aria-label="Send reply"
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#0a84ff] to-[#5e5ce6] text-white disabled:opacity-40"
        >
          {sending ? <Loader2 className="size-5 animate-spin" /> : <ArrowUp className="size-5" />}
        </button>
      </form>
    </section>
  );
}
