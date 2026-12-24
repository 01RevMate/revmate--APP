import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { formatDistanceToNow } from "date-fns";
import { Eye, Flag, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useAuthModal } from "@/hooks/useAuthModal";
import { useProfile } from "@/hooks/useProfile";
import { Avatar } from "@/components/Avatar";
import {
  createStory,
  deleteStory,
  fetchLiveStories,
  fetchMyViewedStoryIds,
  markStoryViewed,
  type Story,
} from "@/lib/engagement";
import { uploadPostImage } from "@/lib/posts";
import { MAX_POST_IMAGE_BYTES, validateImageFile } from "@/lib/uploads";
import { displayUsernameWithoutAt } from "@/lib/usernames";
import { ReportSheet } from "@/components/ReportSheet";

const IMAGE_STORY_MS = 5000;

type StoryGroup = { userId: string; username: string; avatarUrl: string | null; stories: Story[] };

/** Picks a photo and adds it as a 24-hour Pit Stop. */
function usePitStopUpload() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !user) return;
    // Pit Stops are photos; videos belong in Revs.
    if (file.type.startsWith("video/")) {
      toast.error("Pit Stops are for photos — post videos to the feed and they'll show in Revs.");
      return;
    }
    const problem = validateImageFile(file, MAX_POST_IMAGE_BYTES);
    if (problem) {
      toast.error(problem);
      return;
    }
    setUploading(true);
    try {
      const mediaUrl = await uploadPostImage(user.id, file);
      const caption = window.prompt("Add a caption? (optional)") ?? "";
      await createStory({
        userId: user.id,
        mediaUrl,
        mediaType: "image",
        caption,
      });
      toast.success("Added to your Pit Stop — it disappears in 24 hours");
      queryClient.invalidateQueries({ queryKey: ["stories"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't add your story");
    } finally {
      setUploading(false);
    }
  }
  const input = (
    <input
      ref={fileRef}
      type="file"
      accept="image/jpeg,image/png,image/webp,image/gif"
      className="hidden"
      onChange={handleFile}
    />
  );
  return { fileRef, uploading, input };
}

/**
 * Your picture in the post box, Instagram style: tap it to add a Pit Stop
 * (a photo that disappears after 24 hours).
 */
export function PitStopAvatar() {
  const { data: profile } = useProfile();
  const { fileRef, uploading, input } = usePitStopUpload();
  return (
    <>
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        disabled={uploading}
        aria-label="Add a Pit Stop (a photo for 24 hours)"
        title="Add a Pit Stop"
        className="relative shrink-0"
      >
        <Avatar
          photoUrl={profile?.avatar_url}
          fallback={profile?.username ?? "You"}
          className={`size-10 ${uploading ? "animate-pulse" : ""}`}
        />
        <span className="absolute -bottom-0.5 -right-0.5 flex size-4 items-center justify-center rounded-full border-2 border-background bg-primary text-primary-foreground">
          <Plus className="size-2.5" strokeWidth={3} />
        </span>
      </button>
      {input}
    </>
  );
}

/** Row of 24-hour "Pit Stops" at the top of the feed, yours first. */
export function StoriesRow() {
  const { user } = useAuth();
  const { open: openAuthModal } = useAuthModal();
  const { data: profile } = useProfile();
  const queryClient = useQueryClient();
  const { fileRef, uploading, input } = usePitStopUpload();
  const [viewing, setViewing] = useState<number | null>(null);

  const { data: stories } = useQuery({
    queryKey: ["stories"],
    queryFn: fetchLiveStories,
    refetchInterval: 120_000,
  });
  const { data: viewed } = useQuery({
    queryKey: ["stories", "viewed", user?.id],
    queryFn: () => fetchMyViewedStoryIds(user!.id),
    enabled: !!user,
  });

  const groups = useMemo(() => {
    const byUser = new Map<string, StoryGroup>();
    for (const story of stories ?? []) {
      const group = byUser.get(story.user_id) ?? {
        userId: story.user_id,
        username: story.profiles?.username ?? "",
        avatarUrl: story.profiles?.avatar_url ?? null,
        stories: [],
      };
      group.stories.push(story);
      byUser.set(story.user_id, group);
    }
    const list = [...byUser.values()];
    const unseen = (g: StoryGroup) => g.stories.some((s) => !viewed?.has(s.id));
    // Yours first, then people with something you haven't seen, newest first.
    return list.sort((a, b) => {
      if (a.userId === user?.id) return -1;
      if (b.userId === user?.id) return 1;
      if (unseen(a) !== unseen(b)) return unseen(a) ? -1 : 1;
      return (b.stories.at(-1)?.created_at ?? "").localeCompare(a.stories.at(-1)?.created_at ?? "");
    });
  }, [stories, viewed, user?.id]);

  const myGroupIndex = groups.findIndex((g) => g.userId === user?.id);

  // No Pit Stops from anyone: an empty strip is just clutter, so it hides.
  // Members add one by tapping their picture in the post box (PitStopAvatar).
  if (groups.length === 0) return null;

  return (
    <>
      <div className="-mx-3 flex gap-3 overflow-x-auto px-3 pb-1 sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
        {user && myGroupIndex >= 0 && (
          <div className="flex w-16 shrink-0 flex-col items-center gap-1">
            <button
              type="button"
              onClick={() =>
                myGroupIndex >= 0 ? setViewing(myGroupIndex) : fileRef.current?.click()
              }
              disabled={uploading}
              className={`relative rounded-full p-0.5 ${myGroupIndex >= 0 ? "bg-gradient-to-tr from-orange-500 to-fuchsia-500" : ""}`}
              aria-label={myGroupIndex >= 0 ? "View your Pit Stop" : "Add a Pit Stop"}
            >
              <Avatar
                photoUrl={profile?.avatar_url}
                fallback={profile?.username ?? "You"}
                className={`size-14 border-2 border-background ${uploading ? "animate-pulse" : ""}`}
              />
              <span
                role="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.stopPropagation();
                  fileRef.current?.click();
                }}
                className="absolute -bottom-0.5 -right-0.5 flex size-5 items-center justify-center rounded-full border-2 border-background bg-primary text-primary-foreground"
              >
                <Plus className="size-3" strokeWidth={3} />
              </span>
            </button>
            <span className="w-full truncate text-center text-[11px] text-muted-foreground">
              {uploading ? "Uploading…" : "Your stop"}
            </span>
          </div>
        )}
        {groups.map((group, index) =>
          group.userId === user?.id ? null : (
            <button
              key={group.userId}
              type="button"
              onClick={() =>
                user
                  ? setViewing(index)
                  : openAuthModal("Create a free account to watch Pit Stops from other owners.")
              }
              className="flex w-16 shrink-0 flex-col items-center gap-1"
            >
              <span
                className={`rounded-full p-0.5 ${group.stories.some((s) => !viewed?.has(s.id)) ? "bg-gradient-to-tr from-orange-500 to-fuchsia-500" : "bg-border"}`}
              >
                <Avatar
                  photoUrl={group.avatarUrl}
                  fallback={group.username}
                  className="size-14 border-2 border-background"
                />
              </span>
              <span className="w-full truncate text-center text-[11px]">
                {displayUsernameWithoutAt(group.username)}
              </span>
            </button>
          ),
        )}
        {input}
      </div>
      {viewing !== null && groups[viewing] && (
        <StoryViewer
          groups={groups}
          startGroup={viewing}
          onClose={() => {
            setViewing(null);
            queryClient.invalidateQueries({ queryKey: ["stories", "viewed"] });
          }}
          onDeleted={() => queryClient.invalidateQueries({ queryKey: ["stories"] })}
        />
      )}
    </>
  );
}

function StoryViewer({
  groups,
  startGroup,
  onClose,
  onDeleted,
}: {
  groups: StoryGroup[];
  startGroup: number;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const { user } = useAuth();
  const [groupIndex, setGroupIndex] = useState(startGroup);
  const [storyIndex, setStoryIndex] = useState(0);
  const [progress, setProgress] = useState({ id: "", value: 0 });
  const [paused, setPaused] = useState(false);
  // What's being reported is fixed when the sheet opens, so the report and an
  // optional block always go to the Pit Stop and member the reporter saw,
  // whatever the viewer behind the sheet does.
  const [reporting, setReporting] = useState<{ story: Story; username: string } | null>(null);
  // Set only by openReport/closeReport, synchronously, so handlers queued
  // around a render always see whether the sheet is open.
  const reportingRef = useRef<typeof reporting>(null);
  // The tap or key that closes the sheet must not also move the viewer.
  const closedAtRef = useRef(0);
  const frozen = () => !!reportingRef.current || Date.now() - closedAtRef.current < 250;
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const resumeVideoRef = useRef(false);
  const group = groups[groupIndex];
  const story = group?.stories[storyIndex];
  const isMine = story?.user_id === user?.id;
  const halted = paused || reporting !== null;

  // Event handlers (keys, timer, video end, taps) can be stale closures; they
  // always call through this ref so they see the current position.
  const nav = useRef({ next, previous });
  nav.current = { next, previous };

  function next() {
    if (frozen() || !group) return;
    if (storyIndex < group.stories.length - 1) setStoryIndex(storyIndex + 1);
    else if (groupIndex < groups.length - 1) {
      setGroupIndex(groupIndex + 1);
      setStoryIndex(0);
    } else onClose();
  }
  function previous() {
    if (frozen()) return;
    if (storyIndex > 0) setStoryIndex(storyIndex - 1);
    else if (groupIndex > 0) {
      setGroupIndex(groupIndex - 1);
      setStoryIndex(0);
    }
  }

  useEffect(() => {
    if (story && user) void markStoryViewed(story.id, user.id);
  }, [story, user]);

  // Progress of the current photo, kept per Pit Stop: a new one always
  // starts from 0 (it used to inherit the last one's progress and skip).
  const progressRef = useRef({ id: "", value: 0 });
  // The Pit Stop on screen now. Late events from an earlier photo/video
  // (queued timeupdate/ended, old timers) compare against this and are ignored.
  const activeIdRef = useRef("");
  activeIdRef.current = story?.id ?? "";
  const pendingEndRef = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(pendingEndRef.current), []);
  /** A video ended: move on, but only if it's still the one on screen; wait out the after-report pause. */
  function videoEnded(id: string, el: HTMLVideoElement) {
    window.clearTimeout(pendingEndRef.current);
    if (reportingRef.current || activeIdRef.current !== id || videoRef.current !== el) return;
    const wait = 250 - (Date.now() - closedAtRef.current);
    if (wait > 0) {
      pendingEndRef.current = window.setTimeout(() => videoEnded(id, el), wait + 10);
      return;
    }
    nav.current.next();
  }
  if (story && progressRef.current.id !== story.id)
    progressRef.current = { id: story.id, value: 0 };
  const shownProgress = story && progress.id === story.id ? progress.value : 0;

  // Photos advance on a timer; videos advance when they end. Paused while
  // held or while the report sheet is open; resumes where it stopped.
  useEffect(() => {
    if (!story || story.media_type === "video" || halted) return;
    const id = story.id;
    const started = Date.now() - progressRef.current.value * IMAGE_STORY_MS;
    const timer = window.setInterval(() => {
      if (reportingRef.current || activeIdRef.current !== id) return;
      const value = (Date.now() - started) / IMAGE_STORY_MS;
      if (value >= 1) {
        // Wait out the short after-report pause instead of giving up, so a
        // photo stopped near its end still moves on once the sheet closes.
        if (frozen()) return;
        window.clearInterval(timer);
        nav.current.next();
      } else {
        progressRef.current.value = value;
        setProgress({ id, value });
      }
    }, 50);
    return () => window.clearInterval(timer);
  }, [story, halted]);

  // While reporting, the viewer is frozen: keys go to the sheet only (Escape
  // closes the sheet, never the viewer; arrows move the cursor in the note).
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (frozen() || e.defaultPrevented) return;
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") nav.current.next();
      if (e.key === "ArrowLeft") nav.current.previous();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function openReport() {
    if (!story || !group) return;
    const v = videoRef.current;
    resumeVideoRef.current = !!v && !v.paused && !v.ended;
    v?.pause();
    const snap = { story, username: group.username };
    // Set now, not on the next render, so nothing queued in between can move the viewer.
    reportingRef.current = snap;
    setReporting(snap);
  }
  function closeReport() {
    const snap = reportingRef.current;
    // The 250ms pause from closedAt stops this same key/tap moving the viewer.
    closedAtRef.current = Date.now();
    reportingRef.current = null;
    setReporting(null);
    setPaused(false);
    const v = videoRef.current;
    // Carry on only if it's still the same video and it was playing.
    if (v && snap && activeIdRef.current === snap.story.id && resumeVideoRef.current && !v.ended)
      void v.play().catch(() => {});
    resumeVideoRef.current = false;
  }

  if (!group || !story) return null;

  async function handleDelete() {
    if (!story || !window.confirm("Delete this Pit Stop?")) return;
    try {
      await deleteStory(story.id);
      onDeleted();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't delete");
    }
  }

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black"
      role="dialog"
      aria-label="Pit Stop"
    >
      <div className="relative h-full w-full max-w-md">
        {story.media_type === "video" ? (
          <video
            key={story.id}
            ref={videoRef}
            src={story.media_url}
            autoPlay
            playsInline
            className="h-full w-full object-contain"
            onTimeUpdate={(e) => {
              const el = e.currentTarget;
              if (activeIdRef.current !== story.id || videoRef.current !== el) return;
              const value = el.currentTime / (el.duration || 1);
              progressRef.current = { id: story.id, value };
              setProgress({ id: story.id, value });
            }}
            onEnded={(e) => videoEnded(story.id, e.currentTarget)}
          />
        ) : (
          <img
            key={story.id}
            src={story.media_url}
            alt=""
            className="h-full w-full object-contain"
          />
        )}

        {/* Tap left/right halves to go back/forward; hold to pause. */}
        <button
          type="button"
          aria-label="Previous"
          className="absolute inset-y-0 left-0 w-1/3"
          onClick={() => nav.current.previous()}
        />
        <button
          type="button"
          aria-label="Next"
          className="absolute inset-y-0 right-0 w-2/3"
          onClick={() => nav.current.next()}
          onPointerDown={() => setPaused(true)}
          onPointerUp={() => setPaused(false)}
          onPointerLeave={() => setPaused(false)}
        />

        <div
          className="absolute inset-x-0 top-0 bg-gradient-to-b from-black/70 to-transparent p-3"
          style={{ paddingTop: "max(0.75rem, env(safe-area-inset-top))" }}
        >
          <div className="flex gap-1">
            {group.stories.map((s, i) => (
              <div key={s.id} className="h-0.5 flex-1 overflow-hidden rounded-full bg-white/30">
                <div
                  className="h-full bg-white"
                  style={{
                    width: `${i < storyIndex ? 100 : i === storyIndex ? Math.min(100, shownProgress * 100) : 0}%`,
                  }}
                />
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-center gap-2 text-white">
            <Link
              to="/u/$username"
              params={{ username: group.username }}
              onClick={onClose}
              className="flex items-center gap-2"
            >
              <Avatar photoUrl={group.avatarUrl} fallback={group.username} className="size-8" />
              <span className="text-sm font-semibold">
                {displayUsernameWithoutAt(group.username)}
              </span>
            </Link>
            <span className="text-xs text-white/70">
              {formatDistanceToNow(new Date(story.created_at), { addSuffix: true })}
            </span>
            {user && !isMine && (
              <button
                type="button"
                onClick={openReport}
                aria-label="Report this Pit Stop"
                className="relative z-10 ml-auto flex size-11 items-center justify-center"
              >
                <Flag className="size-5" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className={`relative z-10 flex size-11 items-center justify-center ${user && !isMine ? "" : "ml-auto"}`}
            >
              <X className="size-6" />
            </button>
          </div>
        </div>

        {(story.caption || isMine) && (
          <div
            className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-4 pb-8 text-white"
            style={{ paddingBottom: "max(2rem, env(safe-area-inset-bottom))" }}
          >
            {story.caption && <p className="text-center text-sm">{story.caption}</p>}
            {isMine && (
              <div className="relative z-10 mt-3 flex items-center justify-between text-xs">
                <span className="flex items-center gap-1">
                  <Eye className="size-4" /> {story.views_count}{" "}
                  {story.views_count === 1 ? "view" : "views"}
                </span>
                <button type="button" onClick={handleDelete} className="flex items-center gap-1">
                  <Trash2 className="size-4" /> Delete
                </button>
              </div>
            )}
          </div>
        )}
      </div>
      {user && reporting && reporting.story.user_id !== user.id && (
        <ReportSheet
          open
          onOpenChange={(o) => {
            if (!o) closeReport();
          }}
          type="story"
          targetId={reporting.story.id}
          me={user.id}
          authorId={reporting.story.user_id}
          authorName={displayUsernameWithoutAt(reporting.username) || "this member"}
          className="z-[100]"
          onBlocked={() => {
            onDeleted();
            onClose();
          }}
        />
      )}
    </div>
  );
}
