import { loadFailed } from "@/lib/loadState";
import { createFileRoute, Link } from "@tanstack/react-router";
import { absoluteUrl, DEFAULT_DESCRIPTION, seo, SITE_NAME, SITE_TAGLINE } from "@/lib/seo";
import { useQuery, useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { Car, ImagePlus } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAuthModal } from "@/hooks/useAuthModal";
import { COMMUNITY_WRITE_URL, parseHomeSearch } from "@/lib/communityHome";
import { useAuth } from "@/hooks/useAuth";
import { useProfile } from "@/hooks/useProfile";
import { fetchFeed, fetchMyLikedPostIds, type PostWithAuthor } from "@/lib/posts";
import { fetchForYouFeed } from "@/lib/engagement";
import { brandChoices, brandSummary, carChoices, feedFilterCarId } from "@/lib/feedCarFilter";
import { useEngagementFeatures } from "@/lib/features";
import { PitStopAvatar, StoriesRow } from "@/components/Stories";
import { FeedHighlights } from "@/components/FeedHighlights";
import { NewPostsPill } from "@/components/NewPostsPill";
import { HomeModeSwitch } from "@/components/HomeModeSwitch";
import { EssentialsHome } from "@/components/EssentialsHome";
import { useHomeMode } from "@/hooks/useHomeMode";
import { GuestWelcome } from "@/components/GuestWelcome";
import { useGuestWelcomeDismissed } from "@/hooks/useGuestWelcome";
import { KNOWN_MEMBER_KEY, shouldShowGuestWelcome } from "@/lib/guestWelcome";
import { fetchGarage } from "@/lib/garage";
import { fetchFollowing } from "@/lib/follows";
import { PullToRefresh } from "@/components/PullToRefresh";
import { Sidebar } from "@/components/Sidebar";
import { PostComposer } from "@/components/PostComposer";
import { PostCard } from "@/components/PostCard";
import { NewsCard } from "@/components/NewsCard";
import { AdCard } from "@/components/AdCard";
import { fetchAdsForMe, useBusinessesFeature, type AdForMe } from "@/lib/businesses";
import { fetchLiveNews, fetchMyNewsLikes, mergeNewsIntoFeed, useNewsFeature } from "@/lib/news";
import { PostCardSkeleton } from "@/components/PostCardSkeleton";
import { QuietFeed } from "@/components/QuietFeed";
import { FeedScopeBar, type FeedScope } from "@/components/FeedScopeBar";
import { CategoryMenu, type CategoryFilter } from "@/components/CategoryFilterBar";
import { useAdFree } from "@/lib/money";
import { useSeenTracker } from "@/lib/impressions";
import { useMinSkeleton } from "@/hooks/useMinSkeleton";

export const Route = createFileRoute("/")({
  validateSearch: parseHomeSearch,
  head: () =>
    seo({
      title: `${SITE_NAME} — ${SITE_TAGLINE}`,
      description: DEFAULT_DESCRIPTION,
      path: "/",
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: SITE_NAME,
          url: absoluteUrl("/"),
          potentialAction: {
            "@type": "SearchAction",
            target: {
              "@type": "EntryPoint",
              urlTemplate: absoluteUrl("/search?q={search_term_string}"),
            },
            "query-input": "required name=search_term_string",
          },
        },
        {
          "@context": "https://schema.org",
          "@type": "Organization",
          name: SITE_NAME,
          url: absoluteUrl("/"),
          logo: absoluteUrl("/og-default.png"),
        },
      ],
    }),
  component: Home,
});

function Home() {
  const { user, loading } = useAuth();
  const { view } = Route.useSearch();
  const dismissed = useGuestWelcomeDismissed();
  // Lets the next visit skip the welcome before the app has even loaded.
  useEffect(() => {
    if (loading) return;
    try {
      if (user) localStorage.setItem(KNOWN_MEMBER_KEY, "1");
      else localStorage.removeItem(KNOWN_MEMBER_KEY);
    } catch {
      // Storage blocked: the welcome may flash briefly for a member, nothing more.
    }
  }, [user, loading]);
  // People without an account are welcomed first rather than dropped into the tools.
  if (shouldShowGuestWelcome({ signedIn: !!user, dismissed, hasViewParam: view !== undefined })) {
    return <GuestWelcome />;
  }
  return <HomeContent />;
}

function HomeContent() {
  const { user } = useAuth();
  const { data: profile } = useProfile();
  const queryClient = useQueryClient();
  const engagement = useEngagementFeatures();
  const { open: openAuthModal } = useAuthModal();
  const { view, compose, tag: composeTag } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [savedHomeMode, setHomeMode] = useHomeMode();
  const homeMode = view ?? savedHomeMode;
  function changeHomeMode(mode: typeof homeMode) {
    setHomeMode(mode);
    if ((mode === "community") !== (view === "community")) {
      void navigate({ search: mode === "community" ? { view: "community" } : {} });
    }
  }
  // Everyone starts on the full "All" feed so the app reads as busy as it can.
  // "For You" stays available as a tab; it is never auto-selected.
  const [scope, setScope] = useState<FeedScope>("all");
  // Mobile posts via the bottom-nav compose button; desktop opens the same
  // composer from a compact trigger bar instead of showing it inline.
  const [composerOpen, setComposerOpen] = useState(false);
  // Arrived from a "Post your car" link (…?compose=true): open the post box once.
  const [autoComposed, setAutoComposed] = useState(false);
  useEffect(() => {
    if (compose && user && !autoComposed) {
      setAutoComposed(true);
      setComposerOpen(true);
    }
  }, [compose, user, autoComposed]);
  function changeScope(next: FeedScope) {
    setScope(next);
    setPickedCarId(null);
  }
  const [category, setCategory] = useState<CategoryFilter>("all");
  // My Car / Same Brand match every current garage car until the member picks
  // one brand or car below the tabs. The car they post as never changes this.
  const [pickedCarId, setPickedCarId] = useState<string | null>(null);

  const { data: garage } = useQuery({
    queryKey: ["garage", user?.id],
    enabled: !!user,
    queryFn: () => fetchGarage(user!.id),
  });
  const { data: following } = useQuery({
    queryKey: ["following", user?.id],
    enabled: !!user && scope === "friends",
    queryFn: () => fetchFollowing(user!.id),
  });

  useEffect(() => {
    if (!user && scope === "friends") setScope("all");
  }, [scope, user]);

  const currentCars = useMemo(
    () => (garage ?? []).filter((c) => c.ownership_status !== "previous"),
    [garage],
  );
  // The car they usually post as (only preselects the composer).
  const activeCar = useMemo(
    () => currentCars.find((c) => c.id === profile?.active_garage_car_id) ?? null,
    [currentCars, profile?.active_garage_car_id],
  );
  const hasGarageCars = currentCars.length > 0;
  const filterCarId = feedFilterCarId(scope, pickedCarId, currentCars);
  const feedCarChoices =
    scope === "same_brand"
      ? brandChoices(currentCars)
      : scope === "my_car"
        ? carChoices(currentCars)
        : [];
  const {
    data: pages,
    isLoading: feedLoading,
    error: feedError,
    isPending: feedPending,
    fetchStatus: feedFetchStatus,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ["feed", user?.id, scope, category, filterCarId],
    queryFn: ({ pageParam }) =>
      scope === "for_you"
        ? fetchForYouFeed(category === "swaps" ? "for_sale" : category, pageParam)
        : fetchFeed(scope, filterCarId, category === "swaps" ? "for_sale" : category, pageParam),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) =>
      lastPage.length === 30 ? allPages.length * 30 : undefined,
    refetchInterval: 240000,
  });
  const filteredPosts = useMemo(
    () =>
      [...new Map((pages?.pages.flat() ?? []).map((post) => [post.id, post])).values()].filter(
        (post) => category !== "swaps" || Boolean(post.listings?.open_to_swaps),
      ),
    [pages, category],
  );
  const { data: likedIds } = useQuery({
    queryKey: ["feed", "liked", user?.id, filteredPosts.map((p) => p.id)],
    queryFn: () =>
      fetchMyLikedPostIds(
        user!.id,
        filteredPosts.map((p) => p.id),
      ),
    enabled: !!user && filteredPosts.length > 0,
  });

  // RevMate News sits in every feed at its publish time (not in category filters).
  const newsOn = useNewsFeature();
  const { data: news } = useQuery({
    queryKey: ["news", "live"],
    queryFn: fetchLiveNews,
    enabled: newsOn,
    refetchInterval: 240000,
  });
  const { data: newsLikes } = useQuery({
    queryKey: ["news", "liked", user?.id],
    queryFn: () => fetchMyNewsLikes(user!.id),
    enabled: newsOn && !!user,
  });
  const feedItems = useMemo(
    () =>
      mergeNewsIntoFeed(
        filteredPosts,
        newsOn && category === "all" ? (news ?? []) : [],
        hasNextPage === false,
      ),
    [filteredPosts, news, newsOn, category, hasNextPage],
  );

  // Sponsored cards from the ads manager: one every 8 items, matched to the
  // member's area and cars by the database.
  const businessesOn = useBusinessesFeature();
  const adFree = useAdFree();
  // Posts seen in the feed sink next time, so every open feels fresh (0069).
  const seenRef = useSeenTracker(!!user);
  const { data: adsData } = useQuery({
    queryKey: ["ads", "feed", user?.id],
    queryFn: () => fetchAdsForMe("feed"),
    enabled: businessesOn && !!user && !adFree,
    staleTime: 10 * 60_000,
  });
  const ads = adFree ? undefined : adsData;
  const isLoading = useMinSkeleton(feedLoading);
  // With no connection the first load waits (paused) instead of failing.
  const feedFailed = loadFailed({
    isError: !!feedError,
    isPending: feedPending,
    fetchStatus: feedFetchStatus,
  });
  const feedWithAds = useMemo(() => {
    type Item = (typeof feedItems)[number] | { kind: "ad"; ad: AdForMe };
    if (!ads?.length) return feedItems as Item[];
    const out: Item[] = [];
    let next = 0;
    feedItems.forEach((item, i) => {
      out.push(item);
      if ((i + 1) % 8 === 0 && next < ads.length) out.push({ kind: "ad", ad: ads[next++]! });
    });
    return out;
  }, [feedItems, ads]);

  // The For You feed is ranked, so the newest post isn't necessarily first.
  const newestCreatedAt = useMemo(
    () =>
      filteredPosts.reduce<string | null>(
        (newest, post) => (!newest || post.created_at > newest ? post.created_at : newest),
        null,
      ),
    [filteredPosts],
  );

  function refreshFeed() {
    return queryClient.invalidateQueries({ queryKey: ["feed"] });
  }

  return (
    <div className="flex">
      <Sidebar />
      <main className="min-w-0 flex-1">
        {homeMode === "essentials" ? (
          // iOS-style grouped background so the white cards stand out.
          <div className="min-h-screen bg-[#f2f2f7] pb-6 dark:bg-background">
            <div className="mx-auto max-w-2xl space-y-4 px-4 py-4 sm:py-6">
              <HomeModeSwitch mode={homeMode} onModeChange={changeHomeMode} />
              <EssentialsHome />
            </div>
          </div>
        ) : (
          <PullToRefresh onRefresh={refreshFeed}>
            <div className="mx-auto max-w-2xl py-4 sm:px-4 sm:py-6">
              <div className="space-y-4 px-3 sm:px-0">
                {/* Kept in the page for search engines and screen readers, but not shown: the app already says what it is. */}
                <h1 className="sr-only">RevMate — the UK car community</h1>
                <HomeModeSwitch mode={homeMode} onModeChange={changeHomeMode} />
                {!user ? null : scope === "my_groups" ? (
                  <Link
                    to="/groups"
                    className="block rounded-lg border bg-card p-4 text-sm text-primary"
                  >
                    Explore your groups or choose a group to post in →
                  </Link>
                ) : (
                  <>
                    {/* Returning from sign-in gets a visible way to resume on mobile too. */}
                    <div className="flex items-center gap-3">
                      {engagement && user ? (
                        <PitStopAvatar />
                      ) : (
                        <Avatar
                          photoUrl={profile?.avatar_url}
                          fallback={profile?.username ?? "You"}
                          className="size-10 shrink-0"
                        />
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          user
                            ? setComposerOpen(true)
                            : openAuthModal(
                                "Create a free account to post to the feed.",
                                COMMUNITY_WRITE_URL,
                              )
                        }
                        className="flex min-w-0 flex-1 items-center gap-3 text-left"
                      >
                        <span className="flex min-h-11 flex-1 items-center rounded-full bg-muted px-4 text-sm text-muted-foreground">
                          {compose && user ? "Carry on with your post…" : "What's your car up to?"}
                        </span>
                        <span
                          aria-hidden
                          className="flex size-10 shrink-0 items-center justify-center rounded-full text-emerald-600"
                        >
                          <ImagePlus className="size-6" />
                        </span>
                      </button>
                    </div>
                    <Dialog open={composerOpen} onOpenChange={setComposerOpen}>
                      <DialogContent className="sm:max-w-lg">
                        <DialogHeader>
                          <DialogTitle>New post</DialogTitle>
                        </DialogHeader>
                        <PostComposer
                          bare
                          {...(composeTag ? { initialBody: `#${composeTag} ` } : {})}
                          onPosted={() => {
                            refreshFeed();
                            setComposerOpen(false);
                          }}
                          requiredCarIdentity={scope === "my_car" || scope === "same_brand"}
                          garageCars={currentCars}
                          preferredGarageCarId={filterCarId ?? activeCar?.id ?? null}
                          audience={scope === "friends" ? "friends" : "public"}
                        />
                      </DialogContent>
                    </Dialog>
                  </>
                )}

                {engagement && <StoriesRow />}
                {/* One row: who the feed is from, plus a Topic menu, so posts start higher up. */}
                <div className="-mx-3 flex items-center gap-1 pr-3 sm:mx-0 sm:pr-0">
                  <FeedScopeBar
                    scope={scope}
                    onScopeChange={changeScope}
                    hasGarageCars={hasGarageCars}
                    isAuthenticated={!!user}
                    showForYou={engagement}
                    compact
                    className="min-w-0 flex-1"
                  />
                  <CategoryMenu category={category} onCategoryChange={setCategory} />
                </div>
                {user && feedCarChoices.length > 1 && (
                  <div
                    role="group"
                    aria-label={scope === "same_brand" ? "Choose a brand" : "Choose a car"}
                    className="no-scrollbar -mx-3 flex gap-2 overflow-x-auto px-3 py-1 sm:mx-0 sm:px-0"
                  >
                    {[
                      {
                        carId: null as string | null,
                        label: scope === "same_brand" ? "All my brands" : "All my cars",
                      },
                      ...feedCarChoices,
                    ].map((choice) => {
                      const on = filterCarId === choice.carId;
                      return (
                        <button
                          key={choice.carId ?? "all"}
                          type="button"
                          aria-pressed={on}
                          onClick={() => setPickedCarId(choice.carId)}
                          className={`min-h-9 shrink-0 rounded-full px-4 text-sm font-semibold transition-colors ${
                            on
                              ? "bg-primary text-primary-foreground"
                              : "bg-black/[0.05] text-foreground hover:bg-black/10 dark:bg-white/[0.08] dark:hover:bg-white/15"
                          }`}
                        >
                          {choice.label}
                        </button>
                      );
                    })}
                  </div>
                )}
                {engagement && <FeedHighlights />}

                {user && !hasGarageCars && (
                  <Link
                    to="/garage"
                    className="flex items-center gap-3 rounded-3xl bg-card p-4 active:scale-[0.99]"
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                      <Car className="size-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold">Add your car, it takes 30 seconds</p>
                      <p className="text-xs text-muted-foreground">
                        Meet owners of the same car and get MOT and tax reminders.
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground">
                      Add
                    </span>
                  </Link>
                )}

                {feedFailed && (
                  <p role="alert" className="rounded-lg border p-4 text-sm">
                    Could not load discussions.{" "}
                    <button
                      className="text-primary"
                      onClick={() => {
                        refreshFeed();
                        queryClient.invalidateQueries({ queryKey: ["groups"] });
                      }}
                    >
                      Try again
                    </button>
                  </p>
                )}
              </div>

              <NewPostsPill
                newestCreatedAt={newestCreatedAt}
                enabled={scope === "all" || scope === "for_you" || scope === "popular"}
                onShow={() => {
                  window.scrollTo({ top: 0, behavior: "smooth" });
                  void refreshFeed();
                }}
              />
              {/* Phones: one thin line between posts. Wider screens: separate cards. */}
              <div className="feed-list mt-4 divide-y divide-border border-y border-border sm:space-y-4 sm:divide-y-0 sm:border-y-0">
                {isLoading &&
                  Array.from({ length: 3 }).map((_, i) => (
                    <PostCardSkeleton key={i} immersive media={i === 0} />
                  ))}

                {!isLoading &&
                  !feedFailed &&
                  filteredPosts.length === 0 &&
                  (scope === "all" || scope === "for_you" || scope === "popular") &&
                  category === "all" && (
                    <QuietFeed onWrite={user ? () => setComposerOpen(true) : undefined} />
                  )}
                {!isLoading &&
                  !feedFailed &&
                  filteredPosts.length === 0 &&
                  !(
                    (scope === "all" || scope === "for_you" || scope === "popular") &&
                    category === "all"
                  ) && (
                    <div className="mx-3 rounded-lg border border-dashed border-border bg-background p-8 text-center text-sm text-muted-foreground sm:mx-0">
                      {scope === "my_car"
                        ? "No posts about your car yet — be the first."
                        : scope === "same_brand" && !filterCarId && currentCars.length > 0
                          ? `No posts about ${brandSummary(currentCars)} here yet.`
                          : scope === "friends" && following?.length === 0
                            ? "You are not following anyone yet — visit a profile and tap Follow."
                            : scope === "friends"
                              ? "No posts from people you follow in this category yet."
                              : "No posts here yet — try a different filter."}
                    </div>
                  )}

                {!isLoading &&
                  feedWithAds.map((item) =>
                    item.kind === "ad" ? (
                      // Wrapped like posts so the phone divider line isn't hidden by the
                      // global "cards have no outline" style.
                      <div key={`ad-${item.ad.id}`}>
                        <AdCard ad={item.ad} />
                      </div>
                    ) : item.kind === "news" ? (
                      <div key={`news-${item.news.id}`}>
                        <NewsCard news={item.news} liked={newsLikes?.has(item.news.id) ?? false} />
                      </div>
                    ) : (
                      <div key={item.post.id} ref={seenRef} data-post-id={item.post.id}>
                        <PostCard
                          post={item.post}
                          liked={likedIds?.has(item.post.id) ?? false}
                          onDeleted={refreshFeed}
                          immersive
                        />
                      </div>
                    ),
                  )}
                {hasNextPage && (
                  <div className="bg-background px-3 py-3 sm:p-0">
                    <button
                      disabled={isFetchingNextPage}
                      onClick={() => fetchNextPage()}
                      className="w-full rounded-lg border p-3 text-sm"
                    >
                      {isFetchingNextPage ? "Loading…" : "Load more discussions"}
                    </button>
                  </div>
                )}
                {!isLoading && !feedFailed && filteredPosts.length > 0 && hasNextPage === false && (
                  <div className="bg-background px-4 py-8 text-center sm:rounded-lg sm:border sm:border-border">
                    <span
                      aria-hidden="true"
                      className="mx-auto flex size-11 items-center justify-center rounded-full border border-border bg-muted font-mono text-sm font-semibold text-muted-foreground"
                    >
                      •ᴗ•
                    </span>
                    <p className="mt-3 text-sm font-semibold">You’re all caught up</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      That’s everything in this feed for now.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </PullToRefresh>
        )}
      </main>
    </div>
  );
}
