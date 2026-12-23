import { useEffect } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Camera, Trophy } from "lucide-react";
import { InviteIcon, InviteShell, INVITE_BUTTON } from "@/components/InviteShell";
import { useAuth } from "@/hooks/useAuth";
import { skipLandingInInstalledApp } from "@/lib/attribution";
import {
  challengeComposeHref,
  challengeImage,
  cleanChallengeTag,
  findChallengeIdea,
} from "@/lib/challengeLinks";
import { fetchChallengeByTag } from "@/lib/engagement";
import { seo } from "@/lib/seo";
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

  const faces = entries.slice(0, 4);
  const proofWords = [
    count > 0 ? `${count} ${count === 1 ? "car" : "cars"} in` : "Be the first in",
    ends,
    prize ? `Prize: ${prize}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <InviteShell
      cover={
        faces.length >= 4 ? (
          <span className="grid w-full grid-cols-2 gap-1 overflow-hidden rounded-2xl shadow-lg">
            {faces.map((e) => (
              <img key={e.id} src={e.photo!} alt="" className="aspect-square w-full object-cover" />
            ))}
          </span>
        ) : (
          <InviteIcon className="bg-gradient-to-br from-amber-400 to-orange-600 text-white">
            <Trophy className="size-11" aria-hidden />
          </InviteIcon>
        )
      }
      title={title}
      tag={`#${tag}`}
      line={description}
      loginRedirect={compose}
      proof={
        <Link
          to="/tags/$tag"
          params={{ tag }}
          className="flex items-center gap-2 text-sm text-muted-foreground"
        >
          {faces.length > 0 && (
            <span className="flex -space-x-2">
              {faces.map((e) => (
                <img
                  key={e.id}
                  src={e.photo!}
                  alt=""
                  className="size-8 rounded-full border-2 border-background object-cover"
                />
              ))}
            </span>
          )}
          {winner ? (
            <span className="inline-flex items-center gap-1">
              <Trophy className="size-4 text-amber-500" aria-hidden /> Winner picked
            </span>
          ) : (
            proofWords
          )}
        </Link>
      }
      action={
        <Link
          {...((user ? { to: compose } : { to: "/signup", search: { redirect: compose } }) as {
            to: "/";
          })}
          className={INVITE_BUTTON}
        >
          <Camera className="size-5" aria-hidden /> Post your car
        </Link>
      }
      note={
        user
          ? (idea?.prompt ?? "The hashtag's already in your post.")
          : "Free. The hashtag's already in your post."
      }
    />
  );
}
