import { useEffect } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Check, ChevronDown } from "lucide-react";
import { InAppBrowserTip } from "@/components/InAppBrowserTip";
import { useAuth } from "@/hooks/useAuth";
import { countVisit, getAttribution, skipLandingInInstalledApp } from "@/lib/attribution";
import { CAMPAIGNS, campaignHref, findCampaign, type Campaign } from "@/lib/campaigns";
import { trackAdEvent } from "@/lib/tiktokPixel";
import { PRIMARY_ORIGIN } from "@/lib/siteDomains";
import { EmojiIcon } from "@/components/EmojiIcon";

// TikTok / ad landing pages: revmate.co.uk/go/fuel, /go/ev, /go/sell…
// /go/tiktok (or any unknown name) is a link-in-bio page with everything.
export const Route = createFileRoute("/go/$campaign")({
  head: ({ params }) => {
    const c = findCampaign(params.campaign);
    const title = c ? `${c.headline} — RevMate` : "RevMate — the UK car app";
    return {
      meta: [
        { title },
        {
          name: "description",
          content: c?.sub ?? "Fuel prices, EV chargers, car meets and free adverts.",
        },
        { name: "robots", content: "noindex, follow" },
        { property: "og:title", content: title },
        ...(params.campaign === "sell" || params.campaign === "swap"
          ? [
              {
                property: "og:image",
                content: `${PRIMARY_ORIGIN}/${params.campaign === "swap" ? "og-swaps" : "og-sell-free"}.png`,
              },
              { property: "og:image:width", content: "1200" },
              { property: "og:image:height", content: "630" },
            ]
          : []),
      ],
    };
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
    const a = getAttribution();
    // Arrived on another page first and tapped through here: still count it.
    if (/^[a-z0-9_-]{1,40}$/.test(slug)) countVisit(slug, a?.source ?? "direct");
    trackAdEvent("ViewContent", { content_id: slug, content_type: "product" });
  }, [slug, navigate]);

  const others = CAMPAIGNS.filter((x) => x.slug !== c?.slug);
  const menu = (
    <ul className="mt-2 space-y-2">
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

  return (
    <main className="mx-auto max-w-md px-4 pb-10 pt-4">
      <InAppBrowserTip />
      <div className="mt-3 rounded-3xl bg-gradient-to-br from-neutral-900 to-neutral-700 p-6 text-white">
        {/* White logo: the hero is dark in both themes. */}
        <img
          src="/brand/revmate-logo-dark.png"
          alt="RevMate"
          className="h-7 w-auto object-contain"
        />
        {c ? (
          <>
            <span className="mt-5 flex size-14 items-center justify-center rounded-2xl bg-muted">
              <EmojiIcon emoji={c.emoji} className="size-7" />
            </span>
            <h1 className="mt-2 text-3xl font-extrabold leading-tight tracking-tight">
              {c.headline}
            </h1>
            <p className="mt-2 text-white/85">{c.sub}</p>
            {/* The one thing this link promises. */}
            <Link
              {...(ctaLink(c, !!user) as { to: "/" })}
              className="mt-6 flex min-h-13 items-center justify-center gap-2 rounded-2xl bg-white py-3.5 text-lg font-bold text-neutral-900"
            >
              {c.cta} <ArrowRight className="size-5" />
            </Link>
          </>
        ) : (
          <>
            <h1 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight">
              The UK car app
            </h1>
            <p className="mt-2 text-white/85">
              Fuel prices, EV chargers, meets, free adverts and a community of real owners.
            </p>
          </>
        )}
      </div>

      {c ? (
        <>
          <ul className="mt-4 space-y-1.5 px-1 text-sm text-muted-foreground">
            {c.points.map((p) => (
              <li key={p} className="flex items-center gap-2">
                <Check className="size-4 shrink-0 text-emerald-500" aria-hidden /> {p}
              </li>
            ))}
          </ul>
          <details className="group mt-8">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between rounded-2xl px-1 text-sm font-semibold text-muted-foreground">
              More on RevMate
              <ChevronDown
                className="size-4 transition-transform group-open:rotate-180"
                aria-hidden
              />
            </summary>
            {menu}
          </details>
        </>
      ) : (
        <>
          <h2 className="mt-6 px-1 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Pick what you need
          </h2>
          {menu}
          {!user && (
            <p className="mt-6 text-center text-sm text-muted-foreground">
              New here?{" "}
              <Link to="/signup" className="font-medium underline">
                Join RevMate free
              </Link>
            </p>
          )}
        </>
      )}
    </main>
  );
}
