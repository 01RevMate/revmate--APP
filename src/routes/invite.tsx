import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, Copy, Share2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useProfile } from "@/hooks/useProfile";
import { Avatar } from "@/components/Avatar";
import { inviteShareText, inviteUrl, useMyInvites } from "@/lib/invites";

// Invite friends: one link, Share and Copy, and how many have joined.
export const Route = createFileRoute("/invite")({
  head: () => ({
    meta: [{ title: "Invite friends — RevMate" }, { name: "robots", content: "noindex" }],
  }),
  component: InviteFriendsPage,
});

function InviteFriendsPage() {
  const { user, loading } = useAuth();
  const { data: profile } = useProfile();
  const invites = useMyInvites(!!user);
  const [copied, setCopied] = useState(false);

  if (!loading && !user) {
    return (
      <main className="mx-auto max-w-sm px-6 py-16 text-center">
        <p className="text-lg font-semibold">Log in to get your invite link</p>
        <Link
          to="/login"
          search={{ redirect: "/invite" }}
          className="mt-4 inline-flex min-h-11 items-center rounded-full bg-primary px-6 font-semibold text-primary-foreground"
        >
          Log in
        </Link>
      </main>
    );
  }

  const username = profile?.username ?? "";
  const url = username ? inviteUrl(username) : "";
  const joined = invites.data?.joined ?? 0;
  const nextGoal = joined < 3 ? 3 : joined < 10 ? 10 : null;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Couldn't copy. Press and hold the link instead.");
    }
  }

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Join me on RevMate",
          text: inviteShareText(username),
          url,
        });
        return;
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
      }
    }
    await copy();
  }

  return (
    <main className="mx-auto max-w-md px-5 pb-12 pt-6">
      <h1 className="text-[2rem] font-bold leading-tight tracking-tight">Invite friends</h1>
      <p className="mt-1 text-muted-foreground">
        Know someone with a car? RevMate is better with your mates on it.
      </p>

      <section className="mt-6 rounded-3xl border border-border bg-card p-5 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Your link
        </p>
        <p className="mt-1 truncate text-lg font-semibold" aria-live="polite">
          {url ? url.replace(/^https?:\/\//, "") : "…"}
        </p>
        <div className="mt-4 grid grid-cols-[1fr_auto] gap-2">
          <button
            type="button"
            onClick={() => void share()}
            disabled={!url}
            className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-primary text-base font-bold text-primary-foreground disabled:opacity-50"
          >
            <Share2 className="size-5" aria-hidden /> Share
          </button>
          <button
            type="button"
            onClick={() => void copy()}
            disabled={!url}
            aria-label="Copy link"
            className="flex min-h-12 min-w-12 items-center justify-center rounded-2xl bg-muted px-4 disabled:opacity-50"
          >
            {copied ? <Check className="size-5 text-emerald-600" /> : <Copy className="size-5" />}
          </button>
        </div>
      </section>

      {invites.data && (
        <section className="mt-6 flex items-center gap-3 px-1">
          {invites.data.recent.length > 0 && (
            <div className="flex -space-x-2">
              {invites.data.recent.slice(0, 4).map((f) => (
                <Avatar
                  key={f.username}
                  photoUrl={f.avatar_url}
                  fallback={f.username}
                  className="size-8 ring-2 ring-background"
                />
              ))}
            </div>
          )}
          <p className="text-sm text-muted-foreground">
            <strong className="text-foreground">
              {joined} friend{joined === 1 ? "" : "s"} joined
            </strong>
            {nextGoal && (
              <>
                {" · "}
                {nextGoal - joined} more for the {nextGoal === 3 ? "Recruiter" : "Ambassador"} badge
              </>
            )}
          </p>
        </section>
      )}
    </main>
  );
}
