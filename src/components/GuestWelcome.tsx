import { useEffect } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeftRight,
  ArrowRight,
  BadgePoundSterling,
  CalendarDays,
  ChevronRight,
  Fuel,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { dismissGuestWelcome } from "@/hooks/useGuestWelcome";
import { setHomeMode } from "@/hooks/useHomeMode";
import { fetchFeed } from "@/lib/posts";

/** Big tiles so visitors can jump straight to what they came for. */
const JUMP_IN = [
  {
    icon: BadgePoundSterling,
    title: "Cars for sale",
    text: "Buy & Sell",
    to: "/marketplace",
    colour: "bg-[#ff9500]",
  },
  {
    icon: ArrowLeftRight,
    title: "Car swaps",
    text: "Swap your car",
    to: "/swaps",
    colour: "bg-[#af52de]",
  },
  {
    icon: Fuel,
    title: "Cheapest fuel",
    text: "Near you",
    to: "/fuel-prices",
    colour: "bg-[#34c759]",
  },
  {
    icon: CalendarDays,
    title: "Car meets",
    text: "What's on",
    to: "/meets",
    colour: "bg-[#30b0c7]",
  },
] as const;

/** What a visitor without an account sees on Home before they choose to join, log in or look around. */
export function GuestWelcome() {
  const { loading } = useAuth();
  // Once we know this really is a visitor, drop the pre-paint "known" mark so
  // the welcome is visible (e.g. just after signing out).
  useEffect(() => {
    if (!loading) document.documentElement.removeAttribute("data-rm-known");
  }, [loading]);

  const { data: posts } = useQuery({
    queryKey: ["guest-welcome", "preview"],
    queryFn: () => fetchFeed("all", null, "all", 0),
    staleTime: 5 * 60_000,
  });
  const preview = (posts ?? []).filter((post) => post.body.trim().length > 0).slice(0, 3);

  function lookAround() {
    // Guests start on the community feed, so the first thing they see is people.
    setHomeMode("community");
    dismissGuestWelcome();
    window.scrollTo({ top: 0 });
  }

  return (
    <main data-guest-welcome className="mx-auto max-w-md px-4 pb-10 pt-4">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-neutral-950 via-neutral-900 to-slate-800 px-5 pb-5 pt-6 text-white">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-20 -top-20 size-64 rounded-full bg-blue-500/30 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-24 -left-16 size-56 rounded-full bg-emerald-500/15 blur-3xl"
        />
        <img
          src="/brand/revmate-logo-dark.png"
          alt="RevMate"
          className="relative h-11 w-auto object-contain"
        />
        <h1 className="relative mt-6 text-[2rem] font-extrabold leading-[1.1] tracking-tight">
          Welcome to RevMate
        </h1>
        <p className="relative mt-2 text-[15px] leading-snug text-white/75">
          The UK car app. Share your car, find meets, buy, sell and swap, and get help from real
          owners.
        </p>

        <div className="relative mt-6 space-y-2">
          <Link
            to="/signup"
            className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-white px-4 text-base font-bold text-neutral-900 active:scale-[0.99]"
          >
            Join free <ArrowRight className="size-5" />
          </Link>
          <div className="grid grid-cols-2 gap-2">
            <Link
              to="/login"
              className="flex min-h-12 items-center justify-center rounded-2xl border border-white/20 bg-white/10 px-4 text-base font-semibold text-white backdrop-blur active:bg-white/15"
            >
              Log in
            </Link>
            <button
              type="button"
              onClick={lookAround}
              className="flex min-h-12 items-center justify-center rounded-2xl border border-white/20 bg-white/10 px-4 text-base font-semibold text-white backdrop-blur active:bg-white/15"
            >
              Have a look
            </button>
          </div>
        </div>
        <p className="relative mt-3 text-center text-xs text-white/60">
          Free, and joining takes under a minute.
        </p>
      </section>

      <h2 className="mt-7 px-1 text-base font-bold">Jump straight in</h2>
      <ul className="mt-3 grid grid-cols-2 gap-2.5">
        {JUMP_IN.map(({ icon: Icon, title, text, to, colour }) => (
          <li key={title}>
            <Link
              to={to}
              onClick={dismissGuestWelcome}
              className="flex min-h-24 flex-col justify-between rounded-2xl bg-card p-3.5 shadow-[var(--neu-card)] active:scale-[0.98]"
            >
              <span className="flex items-start justify-between">
                <span
                  className={`app-icon flex size-10 items-center justify-center rounded-full text-white ${colour}`}
                >
                  <Icon className="size-5" />
                </span>
                <ChevronRight className="size-4 text-muted-foreground" />
              </span>
              <span className="mt-3 block">
                <span className="block text-sm font-semibold">{title}</span>
                <span className="block text-xs text-muted-foreground">{text}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      {preview.length > 0 && (
        <section className="mt-7 text-left" aria-labelledby="guest-welcome-latest">
          <h2
            id="guest-welcome-latest"
            className="px-1 text-base font-bold"
          >
            Happening on RevMate
          </h2>
          <ul className="mt-2 grid gap-2">
            {preview.map((post) => {
              const photo = post.post_images[0]?.image_url;
              return (
                <li
                  key={post.id}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-border bg-card p-3"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-semibold text-muted-foreground">
                      @{post.profiles?.username ?? "member"}
                    </span>
                    <span className="mt-0.5 line-clamp-2 text-sm">{post.body}</span>
                  </span>
                  {photo ? (
                    <img
                      src={photo}
                      alt=""
                      loading="lazy"
                      width={56}
                      height={56}
                      className="size-14 shrink-0 rounded-xl object-cover"
                    />
                  ) : null}
                </li>
              );
            })}
          </ul>
          <button
            type="button"
            onClick={lookAround}
            className="mt-3 min-h-11 w-full rounded-full border border-input px-4 text-sm font-semibold hover:bg-accent"
          >
            See more
          </button>
        </section>
      )}
    </main>
  );
}
