import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { BadgeCheck, Car, ChevronRight, Hash, Loader2, Lock, Search, Star, Users, Zap } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { Avatar } from "@/components/Avatar";
import { CarLogo } from "@/components/CarLogo";
import { PostCard } from "@/components/PostCard";
import { fetchMyLikedPostIds } from "@/lib/posts";
import { formatPrice } from "@/lib/marketplace";
import { swapValueLabel } from "@/lib/swapAdvert";
import { searchEverything } from "@/lib/search";
import type { SEARCH_TOOLS } from "@/lib/searchPolicy";
import { displayUsername, displayUsernameWithoutAt } from "@/lib/usernames";
import { BUSINESS_CATEGORY_LABELS } from "@/lib/businesses";

export const Route = createFileRoute("/search")({
  validateSearch: (search: Record<string, unknown>): { q?: string } =>
    typeof search["q"] === "string" && search["q"] ? { q: search["q"].slice(0, 100) } : {},
  head: () => ({
    meta: [
      { title: "Search cars, adverts and businesses — RevMate" },
      { name: "description", content: "Search RevMate for cars, adverts, businesses, people, groups, hashtags and charging tools." },
      { property: "og:title", content: "Search cars, adverts and businesses — RevMate" },
      { property: "og:description", content: "Search RevMate for cars, adverts, businesses, people, groups, hashtags and charging tools." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, follow" },
    ],
  }),
  component: SearchPage,
});

type Tab = "all" | "listings" | "businesses" | "models" | "cars" | "people" | "groups" | "tags" | "chargers" | "tools" | "posts";

function SearchPage() {
  const { q = "" } = Route.useSearch();
  const navigate = useNavigate({ from: "/search" });
  const { user, loading } = useAuth();
  const [text, setText] = useState(q);
  const [tab, setTab] = useState<Tab>("all");
  const inputRef = useRef<HTMLInputElement>(null);

  // Update the address (and the results) shortly after typing stops.
  useEffect(() => {
    const timer = setTimeout(() => {
      if (text.trim() !== q)
        void navigate({ search: text.trim() ? { q: text.trim() } : {}, replace: true });
    }, 300);
    return () => clearTimeout(timer);
  }, [text, q, navigate]);
  useEffect(() => inputRef.current?.focus(), []);

  const { data, isFetching } = useQuery({
    queryKey: ["search", q, user?.id ?? "visitor"],
    queryFn: () => searchEverything(q, user?.id ?? null),
    enabled: !loading && q.trim().length >= 2,
    staleTime: 30_000,
  });
  const { data: likedIds } = useQuery({
    queryKey: ["search", "liked", user?.id, data?.posts.map((p) => p.id)],
    queryFn: () =>
      fetchMyLikedPostIds(
        user!.id,
        data!.posts.map((p) => p.id),
      ),
    enabled: !!user && !!data?.posts.length,
  });

  const counts: Record<Exclude<Tab, "all">, number> = {
    listings: data?.listings.length ?? 0,
    businesses: data?.businesses.length ?? 0,
    models: data?.models.length ?? 0,
    cars: data?.cars.length ?? 0,
    people: data?.people.length ?? 0,
    groups: data?.groups.length ?? 0,
    tags: data?.tags.length ?? 0,
    chargers: data?.chargers.length ?? 0,
    tools: data?.tools.length ?? 0,
    posts: data?.posts.length ?? 0,
  };
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const show = (t: Exclude<Tab, "all">) => (tab === "all" || tab === t) && counts[t] > 0;
  const labels: Record<Exclude<Tab, "all">, string> = {
    listings: "For sale",
    businesses: "Businesses",
    models: "Car research",
    cars: "Member cars",
    people: "People",
    groups: "Groups",
    tags: "Hashtags",
    chargers: "Charging",
    tools: "Tools",
    posts: "Posts",
  };

  return (
    <main className="mx-auto max-w-2xl px-4 py-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void navigate({ search: text.trim() ? { q: text.trim() } : {}, replace: true });
        }}
        className="relative"
      >
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          ref={inputRef}
          type="search"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Search adverts, cars, businesses, groups…"
          aria-label="Search RevMate"
          enterKeyHint="search"
          className="w-full rounded-full border border-input bg-background py-3 pl-10 pr-10 text-sm"
        />
        {isFetching && (
          <Loader2 className="absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />
        )}
      </form>

      {q.length >= 2 && data && (
        <div className="filter-scroll -mx-4 -mt-1 -mb-3 flex gap-1.5 overflow-x-auto px-4 py-4 [&::-webkit-scrollbar]:hidden">
          {(["all", ...(Object.keys(labels) as Exclude<Tab, "all">[])] as Tab[])
            .filter((t) => t === "all" || counts[t as Exclude<Tab, "all">] > 0)
            .map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium ${tab === t ? "bg-primary text-primary-foreground" : "bg-muted"}`}
              >
                {t === "all"
                  ? `All (${total})`
                  : `${labels[t as Exclude<Tab, "all">]} (${counts[t as Exclude<Tab, "all">]})`}
              </button>
            ))}
        </div>
      )}

      {q.length < 2 && (
        <p className="mt-8 text-center text-sm text-muted-foreground">
          Type at least two letters. Try “Golf”, “garage”, “charger” or a #tag.
        </p>
      )}
      {q.length >= 2 && !user && !loading && (
        <p className="mt-3 flex items-center gap-2 rounded-xl bg-muted px-3 py-2 text-xs text-muted-foreground">
          <Lock className="size-3.5 shrink-0" />
          Groups, hashtags and member-only posts appear after you sign in.
        </p>
      )}
      {data && data.unavailable.length > 0 && (
        <p className="mt-3 text-xs text-muted-foreground">Some results aren’t available to you right now: {data.unavailable.join(", ")}.</p>
      )}
      {q.length >= 2 && data && total === 0 && !isFetching && (
        <p className="mt-8 text-center text-sm text-muted-foreground">Nothing found for "{q}".</p>
      )}

      <div className="mt-4 space-y-6">
        {show("people") && (
          <Section title="People">
            {data!.people.map((p) => (
              <Link
                key={p.user_id}
                to="/u/$username"
                params={{ username: displayUsernameWithoutAt(p.username) }}
                className="flex items-center gap-3 rounded-lg p-2 hover:bg-accent"
              >
                <Avatar photoUrl={p.avatar_url} fallback={p.username} className="size-10" />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">{displayUsername(p.username)}</span>
                  {p.bio && (
                    <span className="block truncate text-xs text-muted-foreground">{p.bio}</span>
                  )}
                </span>
              </Link>
            ))}
          </Section>
        )}
        {show("tags") && (
          <Section title="Hashtags">
            <div className="flex flex-wrap gap-2">
              {data!.tags.map((t) => (
                <Link
                  key={t.tag}
                  to="/tags/$tag"
                  params={{ tag: t.tag }}
                  className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1.5 text-sm font-medium text-primary"
                >
                  <Hash className="size-3.5" />
                  {t.tag}
                  <span className="text-xs text-muted-foreground">· {t.uses}</span>
                </Link>
              ))}
            </div>
          </Section>
        )}
        {show("cars") && (
          <Section title="Cars">
            {data!.cars.map((c) => (
              <Link
                key={c.id}
                to="/u/$username/cars/$carId"
                params={{ username: displayUsernameWithoutAt(c.profiles?.username), carId: c.id }}
                className="flex items-center gap-3 rounded-lg p-2 hover:bg-accent"
              >
                <Avatar photoUrl={c.photo_url} fallback={c.nickname} className="size-10" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">{c.nickname}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {[c.year, c.make, c.model].filter(Boolean).join(" ")} ·{" "}
                    {displayUsername(c.profiles?.username)}
                  </span>
                </span>
                <CarLogo make={c.make} className="size-6" />
              </Link>
            ))}
          </Section>
        )}
        {show("listings") && (
          <Section title="For sale">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {data!.listings.map((l) => (
                <Link
                  key={l.id}
                  to="/marketplace/$listingId"
                  params={{ listingId: l.id }}
                  className="overflow-hidden rounded-lg border border-border bg-card"
                >
                  <div className="aspect-[4/3] bg-muted">
                    {l.photos?.[0] && (
                      <img
                        src={l.photos[0]}
                        alt=""
                        loading="lazy"
                        className="size-full object-cover"
                      />
                    )}
                  </div>
                  <p className="break-words px-2 pt-1 text-sm font-extrabold">{l.type === "car" && l.open_to_swaps ? swapValueLabel(l.price) : formatPrice(l.price)}</p>
                  <p className="truncate px-2 pb-2 text-xs text-muted-foreground">{l.title}</p>
                </Link>
              ))}
            </div>
          </Section>
        )}
        {show("groups") && (
          <Section title="Groups">
            {data!.groups.map((g) => (
              <Link
                key={g.id}
                to="/groups/$slug"
                params={{ slug: g.slug }}
                className="flex items-center gap-3 rounded-lg p-2 hover:bg-accent"
              >
                <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  {g.make_name ? (
                    <CarLogo make={g.make_name} className="size-7" />
                  ) : (
                    <Users className="size-5" />
                  )}
                </span>
                <span>
                  <span className="block text-sm font-semibold">{g.name}</span>
                  <span className="block text-xs text-muted-foreground">
                    {g.member_count} {g.member_count === 1 ? "member" : "members"}
                  </span>
                </span>
              </Link>
            ))}
          </Section>
        )}
        {show("businesses") && (
          <Section title="Businesses">
            {data!.businesses.map((b) => (
              <Link
                key={b.id}
                to="/businesses/$businessId"
                params={{ businessId: b.id }}
                className="flex items-center gap-3 rounded-lg p-2 hover:bg-accent"
              >
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1 text-sm font-semibold">
                    {b.name}
                    {b.verified && <BadgeCheck className="size-4 text-primary" />}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {BUSINESS_CATEGORY_LABELS[b.category] ?? b.category}
                    {b.town ? ` · ${b.town}` : ""}
                  </span>
                </span>
                {b.reviews_count > 0 && (
                  <span className="flex items-center gap-1 text-xs font-semibold">
                    <Star className="size-3.5 text-amber-500" fill="currentColor" />
                    {Number(b.rating_avg).toFixed(1)} ({b.reviews_count})
                  </span>
                )}
              </Link>
            ))}
          </Section>
        )}
        {show("chargers") && <DestinationSection title="Charging" icon={<Zap className="size-5" />} items={data!.chargers} />}
        {show("tools") && <DestinationSection title="Tools" icon={<Search className="size-5" />} items={data!.tools} />}
        {show("models") && (
          <Section title="Car research">
            {data!.models.map((m) => m.make_slug && m.model_slug && m.generation_slug ? (
              <Link key={m.id} to="/cars/$make/$model/$generation" params={{ make: m.make_slug, model: m.model_slug, generation: m.generation_slug }} className="flex items-center gap-3 rounded-lg p-2 hover:bg-accent">
                <span className="flex size-10 items-center justify-center rounded-lg bg-muted"><CarLogo make={m.make} className="size-7" /></span>
                <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{m.make} {m.model}</span><span className="block truncate text-xs text-muted-foreground">{m.generation}</span></span>
                <Car className="size-4 text-muted-foreground" />
              </Link>
            ) : null)}
          </Section>
        )}
        {show("posts") && (
          <Section title="Posts">
            <div className="space-y-4">
              {data!.posts.map((post) => (
                <PostCard key={post.id} post={post} liked={likedIds?.has(post.id) ?? false} />
              ))}
            </div>
          </Section>
        )}
      </div>
    </main>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
      </h2>
      {children}
    </section>
  );
}

function DestinationSection({ title, icon, items }: { title: string; icon: React.ReactNode; items: (typeof SEARCH_TOOLS)[number][] }) {
  return (
    <Section title={title}>
      {items.map((item) => (
        <Link key={item.id} to={item.to} className="flex items-center gap-3 rounded-lg p-2 hover:bg-accent">
          <span className="flex size-10 items-center justify-center rounded-lg bg-muted text-foreground">{icon}</span>
          <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{item.title}</span><span className="block text-xs text-muted-foreground">{item.detail}</span></span>
          <ChevronRight className="size-4 text-muted-foreground" />
        </Link>
      ))}
    </Section>
  );
}
