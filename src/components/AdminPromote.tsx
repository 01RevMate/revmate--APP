import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Trophy } from "lucide-react";
import { CHALLENGE_IDEAS, challengeImage, challengePath } from "@/lib/challengeLinks";
import { fetchActiveChallenge } from "@/lib/engagement";
import { AdminTopInviters } from "@/components/AdminTopInviters";
import { Check, Copy, ExternalLink, Share2 } from "lucide-react";
import { toast } from "sonner";
import { AdminShareAdverts } from "@/components/AdminShareAdverts";
import { AdminTechPromote } from "@/components/AdminTechPromote";
import { AdminAdLinks } from "@/components/AdminAdLinks";
import {
  cleanUrl,
  fillPost,
  PROMO_CHANNELS,
  PROMO_LINKS,
  PROMO_POSTS,
  promoUrl,
  type PromoChannel,
} from "@/lib/promoKit";

// Admin → Promote: one-tap links and ready-written posts for sharing RevMate.
// Pick where you're posting first so visits and sign-ups are counted per
// channel in Admin → Marketing.

async function copyText(text: string, what: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(`${what} copied`);
    return true;
  } catch {
    toast.error("Couldn't copy. Press and hold the text instead.");
    return false;
  }
}

async function shareText(text: string, url?: string) {
  if (typeof navigator !== "undefined" && "share" in navigator) {
    try {
      await navigator.share(url ? { text, url } : { text });
      return;
    } catch {
      // Cancelled: nothing to do.
      return;
    }
  }
  await copyText(url ? `${text} ${url}` : text, "Text");
}

export function AdminPromote() {
  const [channel, setChannel] = useState<PromoChannel>("facebook");
  const [copied, setCopied] = useState("");
  const groups = [...new Set(PROMO_POSTS.map((p) => p.group))];
  const channelName = PROMO_CHANNELS.find((c) => c.id === channel)?.label ?? "Facebook";

  async function copyAndMark(id: string, text: string, what: string) {
    if (await copyText(text, what)) {
      setCopied(id);
      window.setTimeout(() => setCopied((c) => (c === id ? "" : c)), 2000);
    }
  }

  return (
    <section className="mt-6 max-w-2xl space-y-8">
      <div>
        <h2 className="text-lg font-semibold">Promote RevMate</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Pick where you're posting, then copy a link or a ready-made post. Visits and sign-ups show
          up in Marketing.
        </p>
      </div>

      <div className="sticky top-0 z-10 -mx-4 bg-background/95 px-4 py-2 backdrop-blur">
        <p className="text-sm font-semibold">Where are you posting?</p>
        <div className="filter-scroll -mx-1 mt-2 flex gap-2 overflow-x-auto px-1 py-1">
          {PROMO_CHANNELS.map((c) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={channel === c.id}
              onClick={() => setChannel(c.id)}
              className={`min-h-9 shrink-0 rounded-full px-4 text-sm font-medium ${channel === c.id ? "bg-primary text-primary-foreground" : "bg-muted"}`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {channel === "instagram" && (
        <div className="rounded-2xl bg-amber-500/10 p-3 text-sm">
          <p className="font-semibold">Instagram links don't work in posts or comments</p>
          <p className="mt-1 text-muted-foreground">
            Instagram only lets people tap links in three places, so posts below say "link in my
            bio" instead:
          </p>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-muted-foreground">
            <li>
              <strong className="text-foreground">Your bio:</strong> Edit profile → Links → Add
              external link, paste the link below.
            </li>
            <li>
              <strong className="text-foreground">Stories:</strong> add a story, tap the sticker
              icon, choose Link and paste it.
            </li>
            <li>
              <strong className="text-foreground">DMs:</strong> links in messages are tappable.
            </li>
          </ol>
          <button
            type="button"
            onClick={() => void copyAndMark("ig-bio", promoUrl("/", "instagram"), "Link")}
            className="mt-3 inline-flex min-h-10 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground"
          >
            {copied === "ig-bio" ? <Check className="size-4" /> : <Copy className="size-4" />}
            {copied === "ig-bio" ? "Copied" : "Copy bio link"}
          </button>
        </div>
      )}

      <AdminTechPromote channel={channel} copied={copied} onCopy={copyAndMark} onShare={shareText} />

      <div>
        <h3 className="font-semibold">Links to post</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          The picture is what people see when you post the link on {channelName}. Copy, then paste
          it with a line of your own.
        </p>
        <ul className="mt-3 space-y-3">
          {PROMO_LINKS.map((link) => {
            const url = promoUrl(link.path, channel);
            const id = `link-${link.id}`;
            return (
              <li
                key={link.id}
                className="overflow-hidden rounded-2xl border border-border bg-card"
              >
                <div className="flex gap-3 p-3">
                  <img
                    src={link.image}
                    alt=""
                    loading="lazy"
                    width={1200}
                    height={630}
                    className="aspect-[1200/630] w-32 shrink-0 rounded-lg border border-border object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] font-semibold leading-snug">{link.label}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{link.hint}</p>
                    <p className="mt-1 truncate text-xs font-medium text-primary">
                      {cleanUrl(link.path).replace(/^https:\/\//, "")}
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-[1fr_auto_auto] gap-2 border-t border-border p-2">
                  <button
                    type="button"
                    onClick={() => void copyAndMark(id, url, "Link")}
                    className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground"
                  >
                    {copied === id ? <Check className="size-4" /> : <Copy className="size-4" />}
                    {copied === id ? "Copied" : "Copy link"}
                  </button>
                  <button
                    type="button"
                    aria-label={`Share ${link.label}`}
                    onClick={() => void shareText(link.label, url)}
                    className="flex size-10 items-center justify-center rounded-full bg-muted"
                  >
                    <Share2 className="size-4" />
                  </button>
                  <a
                    href={link.path}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Open ${link.label}`}
                    className="flex size-10 items-center justify-center rounded-full bg-muted"
                  >
                    <ExternalLink className="size-4" />
                  </a>
                </div>
              </li>
            );
          })}
        </ul>
        <p className="mt-2 text-xs text-muted-foreground">
          Selling one car? Share that advert instead (below): its preview shows the car's own photo.
          For a car meet, open a link in Chrome and use Share, then QR code.
        </p>
      </div>

      <ChallengeLinks channel={channel} copied={copied} onCopy={copyAndMark} />

      <AdminShareAdverts channel={channel} />

      <AdminAdLinks />

      <div>
        <h3 className="font-semibold">Ready-made posts</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Tap Copy, then paste into the group or chat. Change the wording so it sounds like you.
        </p>
        {groups.map((group) => (
          <div key={group} className="mt-4">
            <p className="px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {group}
            </p>
            <ul className="mt-2 space-y-2">
              {PROMO_POSTS.filter((p) => p.group === group).map((post) => {
                const text = fillPost(post, channel);
                const id = `post-${post.id}`;
                return (
                  <li key={post.id} className="rounded-2xl border border-border bg-card p-3">
                    <p className="text-sm font-semibold">{post.title}</p>
                    <p className="mt-1.5 whitespace-pre-line break-words text-sm text-muted-foreground">
                      {text}
                    </p>
                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        onClick={() => void copyAndMark(id, text, "Post")}
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground"
                      >
                        {copied === id ? <Check className="size-4" /> : <Copy className="size-4" />}
                        {copied === id ? "Copied" : "Copy"}
                      </button>
                      <button
                        type="button"
                        onClick={() => void shareText(text)}
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-muted px-4 text-sm font-semibold"
                      >
                        <Share2 className="size-4" /> Share
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      <AdminTopInviters />

      <p className="rounded-2xl bg-muted/60 p-3 text-xs text-muted-foreground">
        Tips: post 2 to 3 times a week, not all at once. Reply to people rather than dropping links
        everywhere, and check each group's rules about links first.
      </p>
    </section>
  );
}

/** Challenge links (/c/<tag>): the live one first, then the ready-made ones. */
function ChallengeLinks({
  channel,
  copied,
  onCopy,
}: {
  channel: PromoChannel;
  copied: string;
  onCopy: (id: string, text: string, what: string) => Promise<void>;
}) {
  const { data: live } = useQuery({
    queryKey: ["active-challenge"],
    queryFn: fetchActiveChallenge,
    staleTime: 10 * 60_000,
  });
  const list = [
    ...(live ? [{ tag: live.tag, title: live.title, description: live.description }] : []),
    ...CHALLENGE_IDEAS.filter((c) => c.tag !== live?.tag),
  ];
  const bio = channel === "instagram" || channel === "tiktok";

  return (
    <div>
      <h3 className="flex items-center gap-2 font-semibold">
        <Trophy className="size-4 text-amber-500" aria-hidden /> Challenge links
      </h3>
      <p className="mt-1 text-sm text-muted-foreground">
        Fun to share in car groups. The link shows the challenge and the entries, and "Post your
        car" opens a post with the hashtag in. Start one in Admin → Challenges so it's on everyone's
        feed too.
      </p>
      <ul className="filter-scroll -mx-4 mt-3 flex snap-x gap-3 overflow-x-auto px-4 pb-3">
        {list.map((c) => {
          const url = promoUrl(challengePath(c.tag), channel);
          const post = `${c.title} 🏁 ${c.description || ""} Post your car with #${c.tag}${
            bio ? " (link in bio)" : `: ${url}`
          }`;
          const isLive = live?.tag === c.tag;
          return (
            <li
              key={c.tag}
              className="w-64 shrink-0 snap-start overflow-hidden rounded-2xl border border-border bg-card"
            >
              <div className="relative">
                <img
                  src={challengeImage(c.tag)}
                  alt=""
                  loading="lazy"
                  width={1200}
                  height={630}
                  className="aspect-[1200/630] w-full object-cover"
                />
                {isLive && (
                  <span className="absolute left-2 top-2 rounded-full bg-amber-400 px-2 py-0.5 text-[11px] font-bold text-neutral-900">
                    Live now
                  </span>
                )}
              </div>
              <div className="p-3">
                <p className="font-semibold leading-snug">{c.title}</p>
                <p className="text-xs font-medium text-amber-600">#{c.tag}</p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => void onCopy(`ch-${c.tag}`, url, "Link")}
                    className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full bg-primary px-3 text-sm font-semibold text-primary-foreground"
                  >
                    {copied === `ch-${c.tag}` ? (
                      <Check className="size-4" />
                    ) : (
                      <Copy className="size-4" />
                    )}
                    Link
                  </button>
                  <button
                    type="button"
                    onClick={() => void onCopy(`chp-${c.tag}`, post, "Post")}
                    className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full bg-muted px-3 text-sm font-semibold"
                  >
                    {copied === `chp-${c.tag}` ? (
                      <Check className="size-4" />
                    ) : (
                      <Copy className="size-4" />
                    )}
                    Post
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
