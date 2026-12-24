import { useEffect } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { useAuth } from "@/hooks/useAuth";
import { countVisit, getAttribution, skipLandingInInstalledApp } from "@/lib/attribution";
import {
  CAMPAIGNS,
  campaignHref,
  campaignImage,
  findCampaign,
  type Campaign,
} from "@/lib/campaigns";
import { seo } from "@/lib/seo";
import { trackAdEvent } from "@/lib/tiktokPixel";
import { EmojiIcon } from "@/components/EmojiIcon";
import { LiveCarStrip } from "@/components/LiveCarStrip";
import { InviteIcon, InviteShell, INVITE_BUTTON } from "@/components/InviteShell";

// TikTok / ad landing pages: revmate.co.uk/go/fuel, /go/ev, /go/sell…
// /go/tiktok (or any unknown name) is a link-in-bio page with everything.
export const Route = createFileRoute("/go/$campaign")({
  head: ({ params }) => {
    const c = findCampaign(params.campaign);
    const share = seo({
      title: c ? `${c.headline} — RevMate` : "RevMate — the UK car app",
      description:
        c?.sub ??
        "Buy, sell and swap cars, show off your build, and find fuel and EV chargers. Free.",
      image: campaignImage(params.campaign),
      imageAlt: c?.headline ?? "RevMate, the UK car app",
      noindex: true,
    });
    return { meta: share.meta };
  },
  component: CampaignPage,
});

/** Where a campaign button goes: straight there, or sign up first if it needs an account. */
function ctaLink(c: Campaign, signedIn: boolean) {
  if (c.signUpFirst && !signedIn) {
    return { to: "/signup" as const, search: { redirect: campaignHref(c) } };
  }
  return { to: c.to, search: c.search };
}

function CampaignPage() {
  const { campaign: slug } = Route.useParams();
  const { user } = useAuth();
  const c = findCampaign(slug);
  const navigate = useNavigate();

  useEffect(() => {
    // The Home Screen app reopened here: go to the feed, don't count a visit.
    if (skipLandingInInstalledApp(window.location.pathname)) {
      void navigate({ to: "/", replace: true });
      return;
    }
    // /go/swap and /go/sell only point at the free swap/sell pages: go straight
    // there. That page counts the visit, so it's counted once, not twice.
    if (c && (c.to === "/swap-free" || c.to === "/sell-free") && !c.search && !c.signUpFirst) {
      void navigate({ to: c.to, replace: true });
      return;
    }
    const a = getAttribution();
    // Arrived on another page first and tapped through here: still count it.
    if (/^[a-z0-9_-]{1,40}$/.test(slug)) countVisit(slug, a?.source ?? "direct");
    trackAdEvent("ViewContent", { content_id: slug, content_type: "product" });
  }, [slug, navigate, c]);

  const others = CAMPAIGNS.filter((x) => x.slug !== c?.slug);
  const menu = (
    <ul className="mt-6 space-y-2">
      {others.map((x) => (
        <li key={x.slug}>
          <Link
            {...(ctaLink(x, !!user) as { to: "/" })}
            className="flex min-h-14 items-center gap-3 rounded-2xl border border-border bg-card p-3 hover:bg-muted/50"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted">
              <EmojiIcon emoji={x.emoji} className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{x.cta}</span>
              <span className="block truncate text-xs text-muted-foreground">{x.headline}</span>
            </span>
            <ArrowRight className="size-4 text-muted-foreground" />
          </Link>
        </li>
      ))}
    </ul>
  );

  // A known link: just the invite, like a Facebook group link. One button.
  if (c) {
    return (
      <InviteShell
        cover={
          <InviteIcon className="bg-muted">
            <EmojiIcon emoji={c.emoji} className="size-12" />
          </InviteIcon>
        }
        title={c.headline}
        line={c.sub}
        loginRedirect={campaignHref(c)}
        action={
          <Link {...(ctaLink(c, !!user) as { to: "/" })} className={INVITE_BUTTON}>
            {c.cta} <ArrowRight className="size-5" />
          </Link>
        }
        note={user ? undefined : "Takes a minute to join."}
        // Buying links show real cars straight away, before any sign-up.
        extra={c.slug === "buy" ? <LiveCarStrip bleed={5} /> : undefined}
      />
    );
  }

  // /go/tiktok and other bio links: everything, as a short list.
  return (
    <main className="mx-auto max-w-md px-4 pb-10 pt-[max(env(safe-area-inset-top),1rem)]">
      <div className="flex justify-center">
        <BrandLogo className="h-7 w-auto" />
      </div>
      <h1 className="mt-6 text-center text-[1.75rem] font-extrabold leading-tight tracking-tight">
        The UK car app
      </h1>
      <p className="mt-2 text-center text-muted-foreground">
        Free adverts, car swaps, fuel prices, EV chargers and real owners.
      </p>
      <LiveCarStrip title="Cars on RevMate now" />
      {menu}
      {!user && (
        <p className="mt-6 text-center text-sm text-muted-foreground">
          New here?{" "}
          <Link to="/signup" className="font-semibold text-foreground underline">
            Join RevMate free
          </Link>
        </p>
      )}
    </main>
  );
}
