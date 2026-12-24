import { NEAR_END, shouldFollowChat } from "@/lib/chatScroll";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { format, isSameDay, isSameYear, isToday, isYesterday } from "date-fns";
import { useEffect, useRef, useState } from "react";
import { unreadMessagesKey } from "@/hooks/useUnreadMessages";
import { toast } from "sonner";
import {
  ChevronLeft,
  Bell,
  BellOff,
  Check,
  CheckCheck,
  ImagePlus,
  Loader2,
  Info,
  ArrowUp,
  Trash2,
  Undo2,
  X,
  Flag,
  UserX,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { messagesAfterClear } from "@/lib/chatPreferences";
import { useAuth } from "@/hooks/useAuth";
import { AGE_LIMITS, useOldEnough } from "@/lib/legal";
import { AgeLimitNotice } from "@/components/AgeLimitNotice";
import { useAuthModal } from "@/hooks/useAuthModal";
import { fetchProfileByUsername } from "@/lib/profiles";
import {
  deleteChatForMe,
  fetchChatPreferences,
  fetchOrCreateConversation,
  fetchMessages,
  setChatMuted,
  unsendMessage,
  markConversationRead,
  removeMessageImage,
  sendMessage,
  uploadMessageImage,
} from "@/lib/messages";
import { validateImageFile } from "@/lib/uploads";
import { supabase } from "@/integrations/supabase/client";
import { Avatar } from "@/components/Avatar";
import { ReportSheet } from "@/components/ReportSheet";
import { blockProfile, fetchBlock, unblockProfile } from "@/lib/moderation";
import { MessageImageViewer } from "@/components/MessageImageViewer";
import { displayUsernameWithoutAt } from "@/lib/usernames";
import { ThreadSkeleton } from "@/components/PageSkeletons";
import { useMinSkeleton } from "@/hooks/useMinSkeleton";

export const Route = createFileRoute("/messages/$username")({
  head: ({ params }) => {
    const handle = displayUsernameWithoutAt(params.username);
    const title = `${handle} — Messages — RevMate`;
    const description = `Message ${handle} privately on RevMate.`;
    return {
      meta: [
        { name: "robots", content: "noindex, nofollow" },
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: MessageThreadPage,
});

// Your own messages: iOS blue into indigo, with a soft glow at night.
const MINE_BUBBLE =
  "bg-gradient-to-br from-[#0a84ff] to-[#5e5ce6] text-white dark:shadow-[0_0_18px_-8px_rgba(10,132,255,0.8)]";

function dayLabel(date: Date) {
  if (isToday(date)) return "Today";
  if (isYesterday(date)) return "Yesterday";
  return format(date, isSameYear(date, new Date()) ? "EEE d MMM" : "d MMM yyyy");
}

function MessageThreadPage() {
  const { username } = Route.useParams();
  const oldEnough = useOldEnough(AGE_LIMITS.messages);
  if (!oldEnough) return <AgeLimitNotice years={AGE_LIMITS.messages} feature="Messaging" />;
  // A fresh thread per person: scroll position, "opened at newest", the typed
  // draft and a picked photo never carry over into someone else's chat.
  return <MessageThreadPageContent key={username.toLowerCase()} />;
}

function MessageThreadPageContent() {
  const { username } = Route.useParams();
  const { user } = useAuth();
  const { open: openAuthModal } = useAuthModal();
  const queryClient = useQueryClient();
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [pendingImage, setPendingImage] = useState<{ file: File; previewUrl: string } | null>(null);
  const [openImage, setOpenImage] = useState<string | null>(null);
  const [selectedMessageId, setSelectedMessageId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesViewportRef = useRef<HTMLDivElement>(null);
  const openedChat = useRef(false);
  // How far up the chat someone has scrolled, from the newest message.
  const fromEnd = useRef(0);

  const { data: otherProfile } = useQuery({
    queryKey: ["profile-by-username", username],
    queryFn: () => fetchProfileByUsername(username),
  });

  // Chat block/report (R2): reuses the existing block list; message text is never sent.
  const [reportOpen, setReportOpen] = useState(false);
  const { data: chatBlock } = useQuery({
    queryKey: ["user-block", user?.id, otherProfile?.user_id],
    queryFn: () => fetchBlock(user!.id, otherProfile!.user_id),
    enabled: !!user && !!otherProfile && user.id !== otherProfile.user_id,
  });
  async function toggleChatBlock() {
    if (!user || !otherProfile) return;
    const name = displayUsernameWithoutAt(otherProfile.username);
    try {
      if (chatBlock) {
        await unblockProfile(user.id, otherProfile.user_id);
        toast.success(`${name} unblocked.`);
      } else {
        if (
          !window.confirm(
            `Block ${name}? They won't be able to message you and their posts will disappear.`,
          )
        )
          return;
        await blockProfile(user.id, otherProfile.user_id);
        toast.success(`${name} blocked.`);
      }
      void queryClient.invalidateQueries({
        queryKey: ["user-block", user.id, otherProfile.user_id],
      });
      void queryClient.invalidateQueries({ queryKey: ["feed"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't update this block");
    }
  }

  const { data: conversationId } = useQuery({
    queryKey: ["conversation-id", user?.id, otherProfile?.user_id],
    enabled: !!user && !!otherProfile,
    queryFn: () => fetchOrCreateConversation(user!.id, otherProfile!.user_id),
  });

  const { data: allMessages, refetch } = useQuery({
    queryKey: ["messages", conversationId],
    enabled: !!conversationId,
    queryFn: () => fetchMessages(conversationId!),
    refetchInterval: 10000,
  });

  const { data: chatPrefs, refetch: refetchPrefs } = useQuery({
    queryKey: ["chat-preferences", user?.id],
    enabled: !!user,
    queryFn: () => fetchChatPreferences(user!.id),
  });
  const chatPref = conversationId ? chatPrefs?.get(conversationId) : undefined;
  const muted = chatPref?.muted ?? false;
  const messages = allMessages
    ? messagesAfterClear(allMessages, chatPref?.cleared_at)
    : allMessages;

  async function toggleMute() {
    if (!user || !conversationId) return;
    try {
      await setChatMuted(conversationId, user.id, !muted);
      await refetchPrefs();
      void queryClient.invalidateQueries({ queryKey: ["conversations", user.id] });
      toast.success(muted ? "Notifications on for this chat" : "Chat muted");
    } catch {
      toast.error("Couldn't change notifications for this chat");
    }
  }

  async function handleDeleteChat() {
    if (!user || !conversationId) return;
    try {
      await deleteChatForMe(conversationId, user.id);
      await queryClient.invalidateQueries({ queryKey: ["conversations", user.id] });
      void queryClient.invalidateQueries({ queryKey: ["chat-preferences", user.id] });
      void queryClient.invalidateQueries({ queryKey: unreadMessagesKey(user.id) });
      toast.success("Chat deleted");
      void navigate({ to: "/messages" });
    } catch {
      toast.error("Couldn't delete this chat");
    }
  }

  async function handleUnsend(messageId: string, imagePath: string | null) {
    try {
      await unsendMessage(messageId, imagePath);
      setSelectedMessageId(null);
      await refetch();
      if (user) void queryClient.invalidateQueries({ queryKey: ["conversations", user.id] });
    } catch {
      toast.error("Couldn't unsend that message");
    }
  }

  useEffect(() => {
    if (!conversationId) return;
    const channel = supabase
      .channel(`messages:${conversationId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversationId}`,
        },
        () => queryClient.invalidateQueries({ queryKey: ["messages", conversationId] }),
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [conversationId, queryClient]);

  useEffect(() => {
    if (
      !conversationId ||
      !user ||
      !messages?.some((message) => message.sender_id !== user.id && !message.read_at)
    ) {
      return;
    }
    void markConversationRead(conversationId, user.id)
      .then(() => {
        queryClient.setQueryData(
          ["messages", conversationId],
          messages.map((message) =>
            message.sender_id === user.id || message.read_at
              ? message
              : { ...message, read_at: new Date().toISOString() },
          ),
        );
        void queryClient.invalidateQueries({ queryKey: ["conversations", user.id] });
        void queryClient.invalidateQueries({ queryKey: unreadMessagesKey(user.id) });
      })
      .catch(() => toast.error("Couldn't mark these messages as seen"));
  }, [conversationId, messages, queryClient, user]);

  // The messages aren't on the page until the skeleton goes.
  const showSkeleton = useMinSkeleton(!otherProfile);
  useEffect(() => {
    const viewport = messagesViewportRef.current;
    const last = messages?.at(-1);
    if (!viewport || !last) return;
    const opening = !openedChat.current;
    openedChat.current = true;
    const follow = shouldFollowChat({
      opening,
      mine: last.sender_id === user?.id,
      fromEnd: fromEnd.current,
    });
    if (!follow) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    viewport.scrollTo({
      top: viewport.scrollHeight,
      behavior: opening || still ? "auto" : "smooth",
    });
    // Only when a message arrives, not each time the list is fetched again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages?.length, showSkeleton]);

  // The keyboard shouldn't cover the newest message.
  useEffect(() => {
    const viewport = messagesViewportRef.current;
    if (!viewport) return;
    const observer = new ResizeObserver(() => {
      if (fromEnd.current < NEAR_END) viewport.scrollTop = viewport.scrollHeight;
    });
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [showSkeleton]);

  // On phones the chat covers the whole screen (app bars hidden), so stop the
  // page underneath from scrolling while it's open.
  useEffect(() => {
    if (!window.matchMedia("(max-width: 767px)").matches) return;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    const previewUrl = pendingImage?.previewUrl;
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [pendingImage?.previewUrl]);

  function chooseImage(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const problem = validateImageFile(file);
    if (problem) {
      toast.error(problem);
      return;
    }
    setPendingImage({ file, previewUrl: URL.createObjectURL(file) });
  }

  async function handleSend(event: React.FormEvent) {
    event.preventDefault();
    const nextBody = body.trim();
    if ((!nextBody && !pendingImage) || !user || !conversationId) return;
    setSending(true);
    let uploadedPath: string | undefined;
    try {
      if (pendingImage) {
        uploadedPath = await uploadMessageImage(conversationId, user.id, pendingImage.file);
      }
      await sendMessage(conversationId, user.id, nextBody, uploadedPath);
      setBody("");
      setPendingImage(null);
      await refetch();
      await queryClient.invalidateQueries({ queryKey: ["conversations", user.id] });
    } catch (err) {
      if (uploadedPath) void removeMessageImage(uploadedPath).catch(() => undefined);
      toast.error(err instanceof Error ? err.message : "Couldn't send message");
    } finally {
      setSending(false);
    }
  }

  if (showSkeleton || !otherProfile) {
    return <ThreadSkeleton />;
  }

  const latestOwnMessageId = [...(messages ?? [])]
    .reverse()
    .find((message) => message.sender_id === user?.id)?.id;

  return (
    <div className="fixed inset-x-0 top-0 z-50 flex h-[100dvh] min-h-0 flex-col overflow-hidden bg-background md:static md:z-auto md:mx-auto md:h-[calc(100dvh-4.5rem)] md:max-w-2xl md:border-x md:border-border">
      <header className="relative z-10 flex shrink-0 items-center gap-1.5 border-b border-black/[0.06] bg-background/80 px-1.5 pb-2 pt-[calc(0.5rem+env(safe-area-inset-top))] backdrop-blur-xl backdrop-saturate-150 dark:border-white/[0.08] md:px-3 md:py-2.5">
        <Link
          to="/messages"
          aria-label="Back to messages"
          className="flex size-10 shrink-0 items-center justify-center rounded-full text-foreground hover:bg-accent"
        >
          <ChevronLeft className="size-7 text-[#0a84ff]" strokeWidth={2.25} />
        </Link>
        <Link
          to="/u/$username"
          params={{ username: otherProfile.username }}
          className="flex min-w-0 flex-1 items-center gap-2.5"
        >
          <Avatar
            photoUrl={otherProfile.avatar_url}
            fallback={otherProfile.username}
            className="size-9"
          />
          <span className="min-w-0">
            <span className="block truncate text-[16px] font-semibold leading-tight">
              {displayUsernameWithoutAt(otherProfile.username)}
            </span>
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              {muted && <BellOff className="size-3" />}
              {muted ? "Muted" : "View profile"}
            </span>
          </span>
        </Link>
        {user && otherProfile && otherProfile.user_id !== user.id && (
          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label="Chat options"
              className="flex size-10 shrink-0 items-center justify-center rounded-full text-foreground hover:bg-accent"
            >
              <Info className="size-[22px] text-[#0a84ff]" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              {conversationId && (
                <>
                  <DropdownMenuItem onSelect={() => void toggleMute()}>
                    {muted ? <Bell className="size-4" /> : <BellOff className="size-4" />}
                    {muted ? "Unmute notifications" : "Mute notifications"}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                </>
              )}
              <DropdownMenuItem onSelect={() => void toggleChatBlock()}>
                <UserX className="size-4" />
                {chatBlock ? "Unblock" : "Block"}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setReportOpen(true)}>
                <Flag className="size-4" />
                Report profile
              </DropdownMenuItem>
              {conversationId && (
                <DropdownMenuItem
                  onSelect={() => setConfirmDelete(true)}
                  className="text-destructive focus:text-destructive"
                >
                  <Trash2 className="size-4" />
                  Delete chat
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </header>
      {user && otherProfile && reportOpen && (
        <ReportSheet
          open={reportOpen}
          onOpenChange={setReportOpen}
          type="profile"
          targetId={otherProfile.user_id}
          me={user.id}
          authorId={otherProfile.user_id}
          authorName={displayUsernameWithoutAt(otherProfile.username) || "this member"}
          offerBlock={!chatBlock}
          onBlocked={() =>
            void queryClient.invalidateQueries({
              queryKey: ["user-block", user.id, otherProfile.user_id],
            })
          }
        />
      )}
      {chatBlock && (
        <p className="border-b bg-muted/50 px-4 py-2 text-center text-xs text-muted-foreground">
          You&apos;ve blocked {displayUsernameWithoutAt(otherProfile?.username)}. Neither of you can
          send messages until you unblock them.
        </p>
      )}

      <div
        ref={messagesViewportRef}
        onScroll={({ currentTarget: el }) => {
          fromEnd.current = el.scrollHeight - el.scrollTop - el.clientHeight;
        }}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-4 pt-2 sm:px-5"
      >
        {user &&
          messages?.map((message, index) => {
            const isMine = message.sender_id === user.id;
            const previous = messages[index - 1];
            const next = messages[index + 1];
            const startsDay =
              !previous || !isSameDay(new Date(previous.created_at), new Date(message.created_at));
            const startsGroup = startsDay || previous?.sender_id !== message.sender_id;
            const endsGroup =
              !next ||
              next.sender_id !== message.sender_id ||
              !isSameDay(new Date(next.created_at), new Date(message.created_at));
            const showReceipt = isMine && message.id === latestOwnMessageId;
            return (
              <div key={message.id}>
                {startsDay && (
                  <div
                    className={`mb-2 flex justify-center ${index === 0 ? "mt-2" : "mt-5"}`}
                    aria-label={format(new Date(message.created_at), "PPPP")}
                  >
                    <span className="text-[12px] font-medium text-muted-foreground">
                      {dayLabel(new Date(message.created_at))} at{" "}
                      {format(new Date(message.created_at), "HH:mm")}
                    </span>
                  </div>
                )}
                <div
                  className={`flex gap-2 ${startsGroup ? "mt-3" : "mt-[3px]"} ${isMine ? "justify-end" : "justify-start"}`}
                >
                  {!isMine && (
                    <div className="w-7 shrink-0 self-end">
                      {endsGroup && (
                        <Avatar
                          photoUrl={message.sender.avatar_url}
                          fallback={message.sender.username}
                          className="size-7"
                        />
                      )}
                    </div>
                  )}
                  <div
                    className={`flex max-w-[78%] flex-col ${isMine ? "items-end" : "items-start"}`}
                  >
                    <div
                      onClick={() =>
                        isMine &&
                        setSelectedMessageId((current) =>
                          current === message.id ? null : message.id,
                        )
                      }
                      className={`overflow-hidden rounded-[1.375rem] px-3.5 py-2 text-[16px] leading-[1.35] ${
                        isMine
                          ? `${MINE_BUBBLE} ${startsGroup ? "" : "rounded-tr-[0.375rem]"} ${endsGroup ? "" : "rounded-br-[0.375rem]"}`
                          : `bg-black/[0.06] text-foreground dark:bg-white/[0.11] ${startsGroup ? "" : "rounded-tl-[0.375rem]"} ${endsGroup ? "" : "rounded-bl-[0.375rem]"}`
                      }`}
                    >
                      {message.imageUrl && (
                        <button
                          type="button"
                          onClick={() => setOpenImage(message.imageUrl)}
                          className="-mx-3.5 -mt-2 mb-2 block max-w-[min(70vw,320px)] overflow-hidden bg-black/5 last:mb-[-0.5rem]"
                          aria-label="Open shared photo"
                        >
                          <img
                            src={message.imageUrl}
                            alt="Shared in this conversation"
                            onLoad={() => {
                              // Its height wasn't known when the chat opened at the end.
                              const viewport = messagesViewportRef.current;
                              if (viewport && fromEnd.current < NEAR_END)
                                viewport.scrollTop = viewport.scrollHeight;
                            }}
                            className="max-h-80 w-full object-cover"
                          />
                        </button>
                      )}
                      {message.body && <MessageBody body={message.body} isMine={isMine} />}
                    </div>
                    {isMine && selectedMessageId === message.id && (
                      <button
                        type="button"
                        onClick={() => void handleUnsend(message.id, message.image_path)}
                        className="mt-1.5 flex items-center gap-1 rounded-full bg-black/[0.05] px-3 py-1.5 text-xs font-semibold text-destructive dark:bg-white/[0.08]"
                      >
                        <Undo2 className="size-3.5" /> Unsend
                      </button>
                    )}
                    {endsGroup && (
                      <span className="mt-1 flex items-center gap-1 px-1.5 text-[11px] text-muted-foreground">
                        {format(new Date(message.created_at), "HH:mm")}
                        {showReceipt &&
                          (message.read_at ? (
                            <>
                              <CheckCheck className="size-3.5 text-[#0a84ff]" /> Seen
                            </>
                          ) : (
                            <>
                              <Check className="size-3.5" /> Sent
                            </>
                          ))}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        {user && messages?.length === 0 && (
          <div className="flex min-h-64 flex-col items-center justify-center text-center">
            <Avatar
              photoUrl={otherProfile.avatar_url}
              fallback={otherProfile.username}
              className="size-20"
            />
            <p className="mt-3 text-lg font-semibold">
              Start a conversation with {displayUsernameWithoutAt(otherProfile.username)}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Messages are private between you both.
            </p>
          </div>
        )}
        {!user && (
          <p className="py-10 text-center text-sm text-muted-foreground">
            Sign in to see your conversation with {displayUsernameWithoutAt(otherProfile.username)}.
          </p>
        )}
      </div>

      <form
        onSubmit={user ? handleSend : (event) => event.preventDefault()}
        onFocus={() =>
          !user &&
          openAuthModal(
            `Create a free account to message ${displayUsernameWithoutAt(otherProfile.username)}.`,
          )
        }
        className="shrink-0 border-t border-black/[0.06] bg-background/80 px-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] pt-2 backdrop-blur-xl backdrop-saturate-150 dark:border-white/[0.08] md:px-4 md:pb-3 md:pt-2.5"
      >
        {pendingImage && (
          <div className="relative mb-2 ml-1 w-fit overflow-hidden rounded-xl border border-border bg-muted p-1">
            <img
              src={pendingImage.previewUrl}
              alt="Photo ready to send"
              className="h-24 w-24 rounded-lg object-cover"
            />
            <button
              type="button"
              onClick={() => setPendingImage(null)}
              aria-label="Remove photo"
              className="absolute right-1.5 top-1.5 flex size-7 items-center justify-center rounded-full bg-black/70 text-white"
            >
              <X className="size-4" />
            </button>
          </div>
        )}
        <div className="flex items-end gap-1.5">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="hidden"
            onChange={chooseImage}
          />
          <button
            type="button"
            onClick={() => (user ? fileInputRef.current?.click() : undefined)}
            disabled={sending}
            aria-label="Add a photo"
            className="flex size-10 shrink-0 items-center justify-center rounded-full text-[#0a84ff] hover:bg-black/[0.05] disabled:opacity-50 dark:hover:bg-white/[0.08]"
          >
            <ImagePlus className="size-6" />
          </button>
          <textarea
            value={body}
            onChange={(event) => setBody(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }
            }}
            rows={1}
            maxLength={5000}
            placeholder={user ? "Message…" : "Sign in to write a message…"}
            className="max-h-32 min-h-10 min-w-0 flex-1 resize-none rounded-[1.25rem] border border-transparent bg-black/[0.05] px-4 py-2 text-base leading-6 shadow-none! outline-none placeholder:text-muted-foreground focus:border-transparent dark:bg-white/[0.09]"
          />
          <button
            type="submit"
            disabled={user ? sending || (!body.trim() && !pendingImage) : false}
            aria-label="Send message"
            className={`flex size-10 shrink-0 items-center justify-center rounded-full transition-all disabled:opacity-40 ${body.trim() || pendingImage ? `${MINE_BUBBLE} scale-100` : "bg-black/[0.05] text-muted-foreground dark:bg-white/[0.09]"}`}
          >
            {sending ? (
              <Loader2 className="size-5 animate-spin" />
            ) : (
              <ArrowUp className="size-5" strokeWidth={2.5} />
            )}
          </button>
        </div>
      </form>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this chat?</AlertDialogTitle>
            <AlertDialogDescription>
              It's removed from your messages only.{" "}
              {displayUsernameWithoutAt(otherProfile.username)} keeps their copy, and a new message
              will start a fresh chat.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => void handleDeleteChat()}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {openImage && <MessageImageViewer imageUrl={openImage} onClose={() => setOpenImage(null)} />}
    </div>
  );
}

// Lendawatt requests copy an in-app link into the chat. Plain text isn't
// tappable, so turn it into a button and drop the bare path from the text.
const LENDAWATT_LINK =
  /\n*[^\n]*?(?:https:\/\/revmate\.co\.uk)?\/ev-chargers\/community(?:\?\S*)?\s*$/;

function MessageBody({ body, isMine }: { body: string; isMine: boolean }) {
  const match = body.match(LENDAWATT_LINK);
  if (!match) return <p className="whitespace-pre-wrap break-words">{body}</p>;
  const text = body.slice(0, match.index).trimEnd();
  return (
    <>
      {text && <p className="whitespace-pre-wrap break-words">{text}</p>}
      <a
        href="/ev-chargers/community?tab=requests"
        className={`mt-2 inline-flex min-h-10 items-center justify-center rounded-full px-4 text-sm font-semibold ${
          isMine ? "bg-white text-[#0a84ff]" : "bg-primary text-primary-foreground"
        }`}
      >
        {isMine ? "View my request" : "Open request"}
      </a>
    </>
  );
}
