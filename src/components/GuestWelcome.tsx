import { useEffect } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BadgePoundSterling, CalendarDays, Fuel, Users } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { useAuth } from "@/hooks/useAuth";
import { dismissGuestWelcome } from "@/hooks/useGuestWelcome";
import { setHomeMode } from "@/hooks/useHomeMode";
import { fetchFeed } from "@/lib/posts";

const REASONS = [
  {
    icon: Users,
    title: "Real owners, real cars",
    colour: "bg-[#007aff]",
    text: "See builds, garages and honest answers from people who own the same car as you.",
  },
  {
    icon: CalendarDays,
    title: "Meets near you",
    colour: "bg-[#30b0c7]",
    text: "Find car meets, see who's going and get a reminder the day before.",
  },
  {
    icon: BadgePoundSterling,
    title: "Free adverts and swaps",
    colour: "bg-[#ff9500]",
    text: "Sell your car or parts for free, or swap with another owner.",
  },
  {
    icon: Fuel,
    title: "Handy tools",
    colour: "bg-[#34c759]",
    text: "Fuel prices, EV chargers and help when something goes wrong.",
  },
];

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
    <main data-guest-welcome className="mx-auto max-w-md px-5 pb-10 pt-8 text-center">
      <BrandLogo className="mx-auto h-16 w-32" />
      <h1 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight">
        Welcome to RevMate
      </h1>
      <p className="mt-2 text-base text-muted-foreground">
        The UK car community. Share your car, find meets, buy, sell and swap, and get help from real
        owners.
      </p>

      <div className="mt-6 grid gap-2">
        <Link
          to="/signup"
          className="flex min-h-12 items-center justify-center rounded-full bg-primary px-4 text-base font-bold text-primary-foreground hover:bg-primary/90"
        >
          Join free
        </Link>
        <Link
          to="/login"
          className="flex min-h-12 items-center justify-center rounded-full border border-input px-4 text-base font-semibold hover:bg-accent"
        >
          Log in
        </Link>
        <button
          type="button"
          onClick={lookAround}
          className="min-h-11 rounded-full px-4 text-sm font-semibold text-primary hover:bg-accent"
        >
          Have a look first
        </button>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        Joining is free and takes less than a minute.
      </p>

      <ul className="mt-8 grid gap-2 text-left">
        {REASONS.map(({ icon: Icon, title, text, colour }) => (
          <li key={title} className="flex items-start gap-3 rounded-2xl bg-muted/60 p-3">
            <span
              className={`app-icon flex size-9 shrink-0 items-center justify-center rounded-full text-white ${colour}`}
            >
              <Icon className="size-4" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold">{title}</span>
              <span className="block text-sm text-muted-foreground">{text}</span>
            </span>
          </li>
        ))}
      </ul>

      {preview.length > 0 && (
        <section className="mt-8 text-left" aria-labelledby="guest-welcome-latest">
          <h2
            id="guest-welcome-latest"
            className="px-1 text-sm font-semibold uppercase tracking-wide text-muted-foreground"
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
