import { useEffect } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Camera, Share2, Trophy } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { skipLandingInInstalledApp } from "@/lib/attribution";
import {
  challengeComposeHref,
  challengeImage,
  challengePath,
  cleanChallengeTag,
  findChallengeIdea,
} from "@/lib/challengeLinks";
import { fetchChallengeByTag } from "@/lib/engagement";
import { seo } from "@/lib/seo";
import { PRIMARY_ORIGIN } from "@/lib/siteDomains";
import { fetchPostsByTag } from "@/lib/social";

// revmate.co.uk/c/stancesunday: a challenge people can share. Shows the
// challenge and the latest entries; "Post your car" opens the post box with
// the hashtag in (guests join first, then land there).
export const Route = createFileRoute("/c/$tag")({
  head: ({ params }) => {
    const tag = cleanChallengeTag(params.tag) ?? "challenge";
    const idea = findChallengeIdea(tag);
    return seo({
      title: idea ? `${idea.title} #${tag} — RevMate` : `#${tag} challenge — RevMate`,
      description: idea
        ? `${idea.description} Post your car on RevMate, the UK car app. Free.`
        : `Post your car for #${tag} on RevMate, the UK car app. Free.`,
      image: challengeImage(tag),
      imageAlt: idea ? `${idea.title} on RevMate` : `#${tag} on RevMate`,
      noindex: true,
    });
  },
  component: ChallengePage,
});

const DAY = 86_400_000;

function endsWords(endsOn: string): string | null {
  const today = new Date(new Date().toISOString().slice(0, 10)).getTime();
  const days = Math.round((new Date(endsOn).getTime() - today) / DAY);
  if (days < 0) return null;
  if (days === 0) return "Ends today";
  if (days === 1) return "Ends tomorrow";
  return `${days} days left`;
}

function ChallengePage() {
  const { tag: raw } = Route.useParams();
  const tag = cleanChallengeTag(raw) ?? "";
  const idea = findChallengeIdea(tag);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    // The Home Screen app reopened here: go to the feed.
    if (skipLandingInInstalledApp(window.location.pathname)) {
      void navigate({ to: "/", replace: true });
    }
  }, [navigate]);

  const { data: live } = useQuery({
    queryKey: ["challenge-by-tag", tag],
    queryFn: () => fetchChallengeByTag(tag),
    enabled: !!tag,
    staleTime: 5 * 60_000,
  });
  const { data: posts } = useQuery({
    queryKey: ["posts-by-tag", tag],
    queryFn: () => fetchPostsByTag(tag),
    enabled: !!tag,
    staleTime: 60_000,
  });

  if (!tag) {
    return (
      <main className="mx-auto max-w-md px-4 py-10 text-center">
        <p className="font-semibold">That challenge link isn't right.</p>
        <Link to="/" className="mt-3 inline-block text-primary">
          Go to RevMate
        </Link>
      </main>
    );
  }

  const title = live?.title ?? idea?.title ?? `#${tag}`;
  const description = live?.description || idea?.description || `Post your car with #${tag}.`;
  const ends = live ? endsWords(live.ends_on) : null;
  const prize = (live as { prize?: string | null } | null | undefined)?.prize;
  const winner = live?.winner_post_id ?? null;
  const entries = (posts ?? [])
    .map((p) => ({
      id: p.id,
      photo:
        [...(p.post_images ?? [])].sort((a, b) => a.position - b.position)[0]?.image_url ??
        p.posted_as_garage_car?.photo_url ??
        null,
      who: p.profiles?.username ?? "",
      car: p.posted_as_garage_car
        ? `${p.posted_as_garage_car.make} ${p.posted_as_garage_car.model}`
        : "",
    }))
    .filter((e) => e.photo);
  const count = posts?.length ?? 0;
  const compose = challengeComposeHref(tag);

  async function share() {
    const url = `${PRIMARY_ORIGIN}${challengePath(tag)}?via=sh`;
    const text = `${title} #${tag}: post your car on RevMate`;
    try {
      if (typeof navigator.share === "function") await navigator.share({ text, url });
      else {
        await navigator.clipboard.writeText(`${text} ${url}`);
        toast.success("Link copied");
      }
    } catch {
      // Cancelled.
    }
  }

  return (
    <main className="mx-auto max-w-md px-4 pb-28 pt-4">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-neutral-950 via-neutral-900 to-amber-900/80 p-6 text-white">
        <img
          src="/brand/revmate-logo-dark.png"
          alt="RevMate"
          className="h-7 w-auto object-contain"
        />
        <p className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-3 py-1 text-xs font-semibold text-amber-300">
          <Trophy className="size-3.5" aria-hidden />
          {ends ?? (live ? "Challenge" : "Car challenge")}
        </p>
        <h1 className="mt-3 text-3xl font-extrabold leading-tight tracking-tight">{title}</h1>
        <p className="mt-1 text-lg font-semibold text-amber-300">#{tag}</p>
        <p className="mt-2 text-white/85">{description}</p>
        {prize && <p className="mt-2 text-sm font-semibold text-amber-200">Prize: {prize}</p>}
        <Link
          {...((user ? { to: compose } : { to: "/signup", search: { redirect: compose } }) as {
            to: "/";
          })}
          className="mt-6 flex min-h-13 items-center justify-center gap-2 rounded-2xl bg-white py-3.5 text-lg font-bold text-neutral-900"
        >
          <Camera className="size-5" aria-hidden /> Post your car <ArrowRight className="size-5" />
        </Link>
        <p className="mt-2 text-center text-xs text-white/70">
          {user
            ? (idea?.prompt ?? "Add a photo or two. The hashtag's already in.")
            : "Free. Join in a minute and the hashtag's already in your post."}
        </p>
      </div>

      <div className="mt-6 flex items-center justify-between px-1">
        <h2 className="font-semibold">
          {count > 0 ? `${count} ${count === 1 ? "entry" : "entries"} so far` : "Be the first in"}
        </h2>
        <button
          type="button"
          onClick={() => void share()}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-muted px-3 text-sm font-semibold"
        >
          <Share2 className="size-4" aria-hidden /> Share
        </button>
      </div>

      {entries.length > 0 ? (
        <ul className="mt-3 grid grid-cols-2 gap-2">
          {entries.slice(0, 8).map((e) => (
            <li key={e.id}>
              <Link
                to="/posts/$postId"
                params={{ postId: e.id }}
                className="relative block overflow-hidden rounded-2xl bg-muted"
              >
                <img
                  src={e.photo!}
                  alt={e.car || "Challenge entry"}
                  loading="lazy"
                  className="aspect-square w-full object-cover"
                />
                {winner === e.id && (
                  <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-amber-400 px-2 py-0.5 text-[11px] font-bold text-neutral-900">
                    <Trophy className="size-3" aria-hidden /> Winner
                  </span>
                )}
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-2 pt-6 text-xs text-white">
                  <span className="block truncate font-semibold">{e.car || `@${e.who}`}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 rounded-2xl bg-muted/60 p-4 text-sm text-muted-foreground">
          No photos in yet. Post yours and it shows here first.
        </p>
      )}

      {count > 8 && (
        <Link
          to="/tags/$tag"
          params={{ tag }}
          className="mt-3 block text-center text-sm font-semibold text-primary"
        >
          See every entry
        </Link>
      )}

      <ol className="mt-8 space-y-2 px-1 text-sm text-muted-foreground">
        <li>1. Tap Post your car{user ? "" : " and join free"}.</li>
        <li>2. Add a photo. #{tag} is already in your post.</li>
        <li>3. Share it. The best one gets picked and shouted out.</li>
      </ol>
    </main>
  );
}
