import { Link } from "@tanstack/react-router";
import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUp, ChevronLeft, Mail, Phone, Store, MessageCircle, Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { unreadMessagesKey } from "@/hooks/useUnreadMessages";
import { Avatar } from "@/components/Avatar";
import {
  type BusinessChat,
  type BusinessChatSide,
  type BusinessMessage,
  BUSINESS_CHAT_PAGE,
  businessInboxKey,
  businessMessagesKey,
  businessThreadKey,
  fetchBusinessChatInbox,
  fetchBusinessMessages,
  markBusinessRead,
  sendBusinessMessage,
  setBusinessChatBlocked,
} from "@/lib/businessChat";

function BrandAvatar({
  name,
  logo,
  size = "size-12",
}: {
  name: string;
  logo: string | null;
  size?: string;
}) {
  const [failed, setFailed] = useState<string | null>(null);
  return (
    <span
      className={`${size} flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted`}
    >
      {logo && failed !== logo ? (
        <img
          src={logo}
          alt=""
          className="size-full object-contain p-1"
          onError={() => setFailed(logo)}
        />
      ) : (
        <span className="text-sm font-semibold" aria-label={name}>
          <Store className="size-5" aria-hidden />
        </span>
      )}
    </span>
  );
}

export function BusinessInboxRows({
  rows,
  side,
  query,
}: {
  rows: BusinessChat[];
  side: BusinessChatSide;
  query: string;
}) {
  const filter = query.trim().toLowerCase();
  const visible = rows.filter(
    (r) =>
      r.viewer_side === side &&
      (!filter ||
        [r.business_name, r.customer_name ?? ""].some((v) => v.toLowerCase().includes(filter))),
  );
  return (
    <ul
      className="-mx-2 mt-3"
      aria-label={side === "business" ? "Business conversations" : "Chats with businesses"}
    >
      {visible.map((r) => {
        const asOwner = side === "business";
        const name = asOwner ? (r.customer_name ?? "RevMate member") : r.business_name;
        return (
          <li key={r.thread_id}>
            <Link
              to="/messages"
              search={{ businessChat: r.thread_id, tab: asOwner ? "business" : undefined }}
              className="flex items-center gap-3 rounded-2xl px-2 py-2.5 hover:bg-accent/50"
            >
              {asOwner ? (
                <span className="relative shrink-0">
                  <Avatar photoUrl={r.customer_avatar} fallback={name} className="size-14" />
                  <span className="absolute -bottom-1 -right-1 rounded-full border border-background">
                    <BrandAvatar name={r.business_name} logo={r.business_logo} size="size-6" />
                  </span>
                </span>
              ) : (
                <BrandAvatar name={r.business_name} logo={r.business_logo} size="size-14" />
              )}
              <span className="min-w-0 flex-1">
                <span
                  className={`block truncate text-base ${Number(r.unread_count) > 0 ? "font-bold" : "font-medium"}`}
                >
                  {name}
                </span>
                <span className="block truncate text-xs font-medium text-muted-foreground">
                  {asOwner ? r.business_name : "Business chat"}
                </span>
                <span className="mt-1 block truncate text-sm text-muted-foreground">
                  {r.last_side === side ? "You: " : ""}
                  {r.last_body || "Start a conversation"}
                </span>
              </span>
              {Number(r.unread_count) > 0 && (
                <span
                  className="size-3 shrink-0 rounded-full bg-[#0a84ff]"
                  aria-label={`${r.unread_count} unread`}
                />
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function BusinessChatThread({ id }: { id: string }) {
  const { user, loading } = useAuth();
  return loading ? (
    <p className="p-4 text-sm text-muted-foreground">Opening chat…</p>
  ) : user ? (
    <BusinessChatThreadContent key={`${user.id}:${id}`} id={id} uid={user.id} />
  ) : (
    <div className="p-6">
      <Link to="/login" search={{ redirect: `/messages?businessChat=${encodeURIComponent(id)}` }}>
        Log in to open your business conversation
      </Link>
    </div>
  );
}

function BusinessChatThreadContent({ id, uid }: { id: string; uid: string }) {
  const qc = useQueryClient();
  const context = useQuery({
    queryKey: businessThreadKey(uid, id),
    queryFn: async () => (await fetchBusinessChatInbox(id))[0] ?? null,
    refetchInterval: 15_000,
  });
  const chat = context.data;
  const history = useInfiniteQuery({
    queryKey: businessMessagesKey(uid, id),
    enabled: !!chat,
    initialPageParam: null as { id: string; created_at: string } | null,
    queryFn: ({ pageParam }) => fetchBusinessMessages(id, pageParam),
    getNextPageParam: (last) =>
      last.length === BUSINESS_CHAT_PAGE ? last[last.length - 1] : undefined,
    refetchInterval: 10_000,
  });
  const messages = (history.data?.pages.flat() ?? []).slice().reverse();
  const newest = messages[messages.length - 1];
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [blocking, setBlocking] = useState(false);
  const [confirmBlock, setConfirmBlock] = useState(false);
  const request = useRef<{ body: string; id: string } | null>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const atEnd = useRef(true);
  const earlierHeight = useRef<number | null>(null);
  const lastSeen = useRef<string | null>(null);
  const owner = chat?.viewer_side === "business";
  const name = owner
    ? (chat?.customer_name ?? "RevMate member")
    : (chat?.business_name ?? "Business chat");
  const refresh = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: businessThreadKey(uid, id) }),
      qc.invalidateQueries({ queryKey: businessMessagesKey(uid, id) }),
      qc.invalidateQueries({ queryKey: businessInboxKey(uid) }),
      qc.invalidateQueries({ queryKey: unreadMessagesKey(uid) }),
    ]);
  useEffect(() => {
    const v = viewport.current;
    if (!v) return;
    if (earlierHeight.current !== null) {
      v.scrollTop += v.scrollHeight - earlierHeight.current;
      earlierHeight.current = null;
    } else if (atEnd.current) v.scrollTop = v.scrollHeight;
  }, [messages.length]);
  function readVisible() {
    if (
      !newest ||
      !atEnd.current ||
      document.visibilityState !== "visible" ||
      lastSeen.current === newest.id
    )
      return;
    lastSeen.current = newest.id;
    void markBusinessRead(id, newest.id)
      .then(() => {
        void qc.invalidateQueries({ queryKey: businessInboxKey(uid) });
        void qc.invalidateQueries({ queryKey: unreadMessagesKey(uid) });
      })
      .catch(() => {
        lastSeen.current = null;
      });
  }
  useEffect(() => {
    readVisible();
    document.addEventListener("visibilitychange", readVisible);
    return () => document.removeEventListener("visibilitychange", readVisible);
  }, [newest?.id, uid, id]);
  async function send(e: React.FormEvent) {
    e.preventDefault();
    const text = body.trim();
    if (!chat?.can_send || !text || sending) return;
    if (request.current?.body !== text) request.current = { body: text, id: crypto.randomUUID() };
    setSending(true);
    try {
      await sendBusinessMessage(id, text, request.current.id);
      request.current = null;
      setBody("");
      atEnd.current = true;
      await refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't send. Try again.");
    } finally {
      setSending(false);
    }
  }
  async function block() {
    if (!chat || blocking) return;
    setBlocking(true);
    try {
      await setBusinessChatBlocked(id, !chat.blocked_by_me);
      setConfirmBlock(false);
      await refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't change the chat setting.");
    } finally {
      setBlocking(false);
    }
  }
  const safePhone = chat?.business_phone?.replace(/[^0-9+]/g, "");
  const safeEmail =
    chat?.business_email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(chat.business_email)
      ? chat.business_email
      : null;
  return (
    <div className="fixed inset-x-0 top-0 z-50 flex h-[100dvh] min-h-0 flex-col overflow-hidden bg-background md:static md:z-auto md:mx-auto md:h-[calc(100dvh-4.5rem)] md:max-w-2xl md:border-x md:border-border">
      <header className="shrink-0 border-b border-border bg-background px-3 pb-2 pt-[calc(0.5rem+env(safe-area-inset-top))]">
        <div className="flex items-center gap-2">
          <Link
            to="/messages"
            search={{ tab: owner ? "business" : undefined }}
            aria-label="Back to chats"
            className="flex size-10 items-center justify-center rounded-full hover:bg-muted"
          >
            <ChevronLeft />
          </Link>
          {chat &&
            (owner ? (
              <Avatar photoUrl={chat.customer_avatar} fallback={name} className="size-11" />
            ) : (
              <BrandAvatar name={chat.business_name} logo={chat.business_logo} size="size-11" />
            ))}
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-base font-semibold">{name}</h1>
            <p className="truncate text-xs text-muted-foreground">
              {owner ? `Reply as ${chat?.business_name}` : "Business chat"}
            </p>
          </div>
          {chat && (
            <button
              type="button"
              className="min-h-10 rounded-lg px-2 text-xs font-semibold text-primary"
              disabled={blocking}
              onClick={() => (chat.blocked_by_me ? void block() : setConfirmBlock(true))}
            >
              {chat.blocked_by_me ? "Unblock" : "Block chat"}
            </button>
          )}
        </div>
        {chat && (
          <div className="mt-2 flex flex-wrap items-center gap-2 pl-12 text-xs">
            {owner && (
              <span className="flex items-center gap-1 rounded-full bg-muted px-2 py-1">
                <BrandAvatar name={chat.business_name} logo={chat.business_logo} size="size-5" />
                {chat.business_name}
              </span>
            )}
            <Link
              to="/businesses/$businessId"
              params={{ businessId: chat.business_id }}
              className="font-semibold text-primary"
            >
              Business profile
            </Link>
            {owner && chat.customer_name && (
              <Link
                to="/u/$username"
                params={{ username: chat.customer_name }}
                className="font-semibold text-primary"
              >
                Member profile
              </Link>
            )}
            {!owner && safePhone && (
              <a href={`tel:${safePhone}`} className="flex items-center gap-1 text-primary">
                <Phone className="size-3.5" />
                Call
              </a>
            )}
            {!owner && safeEmail && (
              <a href={`mailto:${safeEmail}`} className="flex items-center gap-1 text-primary">
                <Mail className="size-3.5" />
                Email
              </a>
            )}
          </div>
        )}
        {confirmBlock && (
          <div className="mt-2 rounded-lg bg-muted p-2 text-sm">
            Block new messages in this conversation?{" "}
            <button
              type="button"
              className="font-semibold text-destructive"
              onClick={() => void block()}
            >
              Block
            </button>{" "}
            ·{" "}
            <button type="button" onClick={() => setConfirmBlock(false)}>
              Cancel
            </button>
          </div>
        )}
      </header>
      <div
        ref={viewport}
        onScroll={(e) => {
          const v = e.currentTarget;
          atEnd.current = v.scrollHeight - v.scrollTop - v.clientHeight < 100;
          readVisible();
        }}
        className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain p-4"
      >
        {context.isLoading && (
          <p className="text-sm text-muted-foreground">Opening conversation…</p>
        )}
        {context.isError && (
          <button type="button" className="text-primary" onClick={() => void context.refetch()}>
            Couldn't open. Try again.
          </button>
        )}
        {context.data === null && (
          <p className="text-sm text-muted-foreground">This conversation is unavailable.</p>
        )}
        {chat && history.hasNextPage && (
          <button
            type="button"
            className="mx-auto block text-sm font-medium text-primary"
            disabled={history.isFetchingNextPage}
            onClick={() => {
              if (viewport.current) earlierHeight.current = viewport.current.scrollHeight;
              void history.fetchNextPage();
            }}
          >
            Load earlier messages
          </button>
        )}
        {chat && history.isError && (
          <button type="button" className="text-primary" onClick={() => void history.refetch()}>
            Couldn't load messages. Try again.
          </button>
        )}
        {chat && !history.isPending && !history.isError && messages.length === 0 && (
          <div className="mt-8 text-center text-sm text-muted-foreground">
            <MessageCircle className="mx-auto mb-2 size-7" />
            Start a private conversation with {name}.
          </div>
        )}
        {messages.map((m: BusinessMessage) => (
          <div key={m.id} className={`flex ${m.mine ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[84%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-sm ${m.mine ? "bg-[#0a84ff] text-white" : "bg-muted text-foreground"}`}
            >
              {m.body}
              <span
                className={`mt-1 block text-right text-[10px] ${m.mine ? "text-white/80" : "text-muted-foreground"}`}
              >
                {new Date(m.created_at).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
                {m.mine && m.read_at ? " · Read" : ""}
              </span>
            </div>
          </div>
        ))}
      </div>
      {chat?.can_send ? (
        <form
          onSubmit={send}
          className="flex shrink-0 items-end gap-2 border-t border-border bg-background p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
        >
          <textarea
            aria-label={owner ? `Message as ${chat.business_name}` : "Message business"}
            placeholder={owner ? `Reply as ${chat.business_name}` : "Message business"}
            value={body}
            maxLength={5000}
            rows={1}
            onChange={(e) => {
              setBody(e.target.value);
              request.current = null;
            }}
            className="min-h-11 min-w-0 flex-1 resize-none rounded-2xl border border-border bg-muted px-3 py-3 text-base"
            disabled={sending}
          />
          <button
            type="submit"
            disabled={sending || !body.trim()}
            aria-label="Send message"
            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground disabled:opacity-40"
          >
            {sending ? <Loader2 className="size-5 animate-spin" /> : <ArrowUp className="size-5" />}
          </button>
        </form>
      ) : (
        chat && (
          <p className="shrink-0 border-t border-border p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-center text-sm text-muted-foreground">
            New messages are unavailable in this conversation.
          </p>
        )
      )}
    </div>
  );
}
