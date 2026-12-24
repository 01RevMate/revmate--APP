import { LoadProblem } from "@/components/LoadProblem";
import { loadFailed } from "@/lib/loadState";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ProfileProgress } from "@/components/ProfileProgress";
import { profileSteps } from "@/lib/profileProgress";
import { readPendingAdvertDetails, takeSellAfterAdd } from "@/lib/pendingAdvert";
import { MyAreaCard } from "@/components/MyAreaCard";
import { ProfileBusinessCard } from "@/components/ProfileBusinessCard";
import { fetchProfileSeo } from "@/lib/seoData";
import { profileHead } from "@/lib/seoHeads";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, Flag, Loader2, MessageCircle, UserPlus, UserX } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useAuthModal } from "@/hooks/useAuthModal";
import { PERSONA_LABELS } from "@/hooks/useProfile";
import {
  fetchProfileByUsername,
  updateProfile,
  SOCIAL_PLATFORMS,
  normaliseSocial,
  socialInputValue,
  useExtraSocialsFeature,
  type SocialPlatformKey,
  type Profile,
} from "@/lib/profiles";
import {
  addGarageCar,
  fetchGarage,
  FUEL_TYPE_LABELS,
  TRANSMISSION_LABELS,
  type GarageCar,
} from "@/lib/garage";
import { fetchMyLikedPostIds, fetchPostsByUser } from "@/lib/posts";
import { fetchActiveListingsByUser } from "@/lib/listings";
import { swapValueLabel } from "@/lib/swapAdvert";
import { supabase } from "@/integrations/supabase/client";
import { Avatar } from "@/components/Avatar";
import { GarageCarTile } from "@/components/GarageCarTile";
import { PostCard } from "@/components/PostCard";
import { RichText } from "@/components/RichText";
import { LevelBadge } from "@/components/LevelBadge";
import { FoundingBadge } from "@/components/FoundingMember";
import { PlusBadge } from "@/components/PlusBadge";
import { ProfileBadges } from "@/components/ProfileBadges";
import { useVerifiedProfiles, VerifiedBadge } from "@/components/VerifiedBadge";
import { useSocialFeatures } from "@/lib/features";
import { fetchSavedPosts, VERIFIED_LABELS } from "@/lib/social";
import { SocialLinksDisplay, SocialLinksEditor } from "@/components/SocialLinks";
import { FollowButton } from "@/components/FollowButton";
import { ProfileConnections, ProfileStatsBar } from "@/components/ProfileSocial";
import { EditableImage } from "@/components/EditableImage";
import { ImageUploadField } from "@/components/ImageUploadField";
import { CarLogo } from "@/components/CarLogo";
import { PostingIdentitySwitcher } from "@/components/PostingIdentitySwitcher";
import { VehicleCatalogPicker } from "@/components/VehicleCatalogPicker";
import { Button } from "@/components/ui/button";
import { carLabel, type Car } from "@/lib/cars";
import { blockProfile, fetchBlock, unblockProfile } from "@/lib/moderation";
import { ReportSheet } from "@/components/ReportSheet";
import { displayUsername } from "@/lib/usernames";
import {
  EMPTY_VEHICLE_CATALOG_SELECTION,
  garageFuelTypeForCatalogFuel,
  type VehicleCatalogSelection,
} from "@/lib/vehicleCatalog";
import { recordProfileView } from "@/lib/follows";
import { modelPowertrain } from "@/lib/ukModels";
import { ProfileSkeleton } from "@/components/PageSkeletons";
import { useMinSkeleton } from "@/hooks/useMinSkeleton";

export const Route = createFileRoute("/u/$username")({
  loader: ({ params }) => fetchProfileSeo(params.username),
  head: ({ params, loaderData }) => profileHead(params.username, loaderData ?? null),
  component: GarageProfilePage,
});

function GarageProfilePage() {
  const { username } = Route.useParams();
  const { user } = useAuth();
  const { open: openAuthModal } = useAuthModal();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [adding, setAdding] = useState(false);

  const {
    data: profile,
    isLoading,
    refetch: refetchProfile,
    isError: profileError,
    isPending: profilePending,
    fetchStatus: profileFetchStatus,
  } = useQuery({
    queryKey: ["profile-by-username", username],
    queryFn: () => fetchProfileByUsername(username),
  });

  const isOwner = !!user && !!profile && user.id === profile.user_id;

  useEffect(() => {
    if (!user || !profile || user.id === profile.user_id) return;
    void recordProfileView(profile.user_id).catch(() => undefined);
  }, [profile, user]);

  const { data: block } = useQuery({
    queryKey: ["user-block", user?.id, profile?.user_id],
    enabled: !!user && !!profile && !isOwner,
    queryFn: () => fetchBlock(user!.id, profile!.user_id),
  });

  const { data: garage } = useQuery({
    queryKey: ["garage", profile?.user_id],
    enabled: !!profile,
    queryFn: () => fetchGarage(profile!.user_id),
  });

  const { data: posts } = useQuery({
    queryKey: ["posts-by-user", profile?.user_id],
    enabled: !!profile,
    queryFn: () => fetchPostsByUser(profile!.user_id),
  });

  const { data: likedPostIds } = useQuery({
    queryKey: ["posts-by-user", "liked", user?.id, posts?.map((p) => p.id)],
    queryFn: () =>
      fetchMyLikedPostIds(
        user!.id,
        posts!.map((p) => p.id),
      ),
    enabled: !!user && !!posts && posts.length > 0,
  });

  const social = useSocialFeatures();
  const verifiedType = useVerifiedProfiles()?.get(profile?.user_id ?? "");
  const [activityTab, setActivityTab] = useState<"posts" | "saved">("posts");
  const { data: savedPosts } = useQuery({
    queryKey: ["saved-posts", user?.id],
    queryFn: () => fetchSavedPosts(user!.id),
    enabled: isOwner && social && activityTab === "saved",
  });
  const { data: savedLikedIds } = useQuery({
    queryKey: ["saved-posts", "liked", user?.id, savedPosts?.map((p) => p.id)],
    queryFn: () =>
      fetchMyLikedPostIds(
        user!.id,
        savedPosts!.map((p) => p.id),
      ),
    enabled: !!user && !!savedPosts && savedPosts.length > 0,
  });

  const currentGarageCars = (garage ?? []).filter((car) => car.ownership_status !== "previous");
  const previousGarageCars = (garage ?? []).filter((car) => car.ownership_status === "previous");

  const { data: activeListings } = useQuery({
    queryKey: ["listings", "by-user", profile?.user_id],
    enabled: !!profile,
    queryFn: () => fetchActiveListingsByUser(profile!.user_id),
  });
  const forSaleGarageCarIds = new Set(
    (activeListings ?? []).map((l) => l.garage_car_id).filter((id): id is string => !!id),
  );

  function refreshProfile() {
    queryClient.invalidateQueries({ queryKey: ["profile-by-username", username] });
  }

  const navigate = useNavigate();

  function refreshGarage() {
    queryClient.invalidateQueries({ queryKey: ["garage", profile?.user_id] });
  }

  const [reportOpen, setReportOpen] = useState(false);

  async function toggleBlock() {
    if (!user || !profile) return openAuthModal("Create a free account to block profiles.");
    try {
      if (block) {
        await unblockProfile(user.id, profile.user_id);
        toast.success("Profile unblocked.");
      } else {
        if (
          !window.confirm(
            `Block ${displayUsername(profile.username)}? Their posts will disappear and they won't be able to message you.`,
          )
        )
          return;
        await blockProfile(user.id, profile.user_id);
        toast.success("Profile blocked.");
      }
      queryClient.invalidateQueries({ queryKey: ["user-block", user.id, profile.user_id] });
      queryClient.invalidateQueries({ queryKey: ["posts-by-user", profile.user_id] });
      queryClient.invalidateQueries({ queryKey: ["feed"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't update this block");
    }
  }

  const showSkeleton = useMinSkeleton(isLoading);
  if (showSkeleton) {
    return <ProfileSkeleton />;
  }

  if (
    profile === undefined &&
    loadFailed({
      isError: profileError,
      isPending: profilePending,
      fetchStatus: profileFetchStatus,
    })
  ) {
    return <LoadProblem what="this profile" onRetry={refetchProfile} />;
  }
  // Not fetched yet (e.g. the server render): a skeleton, never "Not found".
  if (profile === undefined && profilePending) {
    return <ProfileSkeleton />;
  }

  if (!profile) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <h1 className="text-2xl font-semibold tracking-tight">Not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          There's no RevMate profile at {displayUsername(username)}.
        </p>
      </div>
    );
  }

  async function handleCoverUploaded(url: string) {
    await updateProfile(profile!.user_id, { cover_photo_url: url });
    refreshProfile();
  }

  async function handleAvatarUploaded(url: string) {
    await updateProfile(profile!.user_id, { avatar_url: url });
    refreshProfile();
  }

  return (
    <div className="mx-auto max-w-3xl">
      <EditableImage
        userId={profile.user_id}
        editable={isOwner}
        onUploaded={handleCoverUploaded}
        className="h-40 w-full bg-muted sm:h-56"
        rounded="rounded-none"
        label="Change cover"
        showTrigger={editing}
        aspect={16 / 9}
        cropTitle="Crop your cover photo"
        successMessage="Cover photo updated."
      >
        {profile.cover_photo_url && (
          <img src={profile.cover_photo_url} alt="" className="size-full object-cover" />
        )}
      </EditableImage>

      <div className="px-4">
        <div className="-mt-10 flex items-end justify-between gap-3">
          <EditableImage
            userId={profile.user_id}
            editable={isOwner}
            onUploaded={handleAvatarUploaded}
            showTrigger={editing}
            aspect={1}
            circular
            cropTitle="Crop your profile picture"
            successMessage="Profile picture updated."
          >
            <Avatar
              photoUrl={profile.avatar_url}
              fallback={profile.username}
              className="size-20 border-4 border-background"
            />
          </EditableImage>
          {isOwner ? (
            <div className="mb-0 flex items-center gap-2 self-end">
              <Link
                to="/analytics"
                className="inline-flex rounded-md border border-input px-3 py-1.5 text-sm font-semibold hover:bg-accent"
              >
                Account Stats
              </Link>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setEditing((v) => !v)}
              >
                {editing ? "Close" : "Edit profile"}
              </Button>
            </div>
          ) : (
            <div className="mt-12 flex flex-wrap gap-2 self-end">
              {!block && (
                <Link
                  to="/messages/$username"
                  params={{ username: profile.username }}
                  onClick={(e) => {
                    if (!user) {
                      e.preventDefault();
                      openAuthModal(
                        `Create a free account to message ${displayUsername(profile.username)}.`,
                      );
                    }
                  }}
                  className="flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                >
                  <MessageCircle className="size-3.5" />
                  Message
                </Link>
              )}
              {!block &&
                (user ? (
                  <FollowButton myId={user.id} otherId={profile.user_id} />
                ) : (
                  <button
                    onClick={() => openAuthModal("Create a free account to follow people.")}
                    className="flex items-center gap-1.5 rounded-md border border-input px-3 py-1.5 text-sm font-medium hover:bg-accent"
                  >
                    <UserPlus className="size-3.5" />
                    Follow
                  </button>
                ))}
              {user && (
                <button
                  onClick={toggleBlock}
                  className={`flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium hover:bg-accent ${block ? "border-destructive/40 text-destructive" : "border-input"}`}
                >
                  <UserX className="size-3.5" /> {block ? "Unblock" : "Block"}
                </button>
              )}
              {user && (
                <button
                  onClick={() => setReportOpen(true)}
                  className="flex items-center gap-1.5 rounded-md border border-input px-3 py-1.5 text-sm font-medium hover:bg-accent"
                >
                  <Flag className="size-3.5" /> Report
                </button>
              )}
              {user && (
                <ReportSheet
                  open={reportOpen}
                  onOpenChange={setReportOpen}
                  type="profile"
                  targetId={profile.user_id}
                  me={user.id}
                  authorId={profile.user_id}
                  authorName={displayUsername(profile.username)}
                  offerBlock={!block}
                  onBlocked={() => {
                    queryClient.invalidateQueries({
                      queryKey: ["user-block", user.id, profile.user_id],
                    });
                    queryClient.invalidateQueries({ queryKey: ["feed"] });
                  }}
                />
              )}
            </div>
          )}
        </div>

        <h1 className="mt-2 flex items-center gap-1.5 text-2xl font-semibold tracking-tight">
          {displayUsername(profile.username)}
          <VerifiedBadge userId={profile.user_id} className="size-5" />
        </h1>
        <p className="text-sm text-muted-foreground">
          {PERSONA_LABELS[profile.persona]}
          {verifiedType && ` · ${VERIFIED_LABELS[verifiedType]}`}
        </p>
        <LevelBadge userId={profile.user_id} streak={profile.current_streak} />
        <FoundingBadge userId={profile.user_id} />
        <PlusBadge userId={profile.user_id} />
        {profile.bio && (
          <p className="mt-2 max-w-2xl whitespace-pre-wrap break-words text-[15px]">
            <RichText text={profile.bio} />
          </p>
        )}

        <div className="mt-3">
          <SocialLinksDisplay profile={profile} />
        </div>
        {isOwner && !editing && (
          <ProfileProgress
            steps={profileSteps({
              avatarUrl: profile.avatar_url,
              bio: profile.bio,
              socials: [
                profile.social_instagram,
                profile.social_tiktok,
                profile.social_youtube,
                profile.social_facebook,
                profile.social_x,
                profile.social_snapchat,
              ],
              cars: garage ?? [],
              postCount: posts?.length ?? 0,
            })}
            onEdit={() => setEditing(true)}
          />
        )}
        <ProfileStatsBar userId={profile.user_id} />
        <ProfileBadges userId={profile.user_id} />

        {isOwner && editing && (
          <>
            <EditProfileForm
              profile={profile}
              onSaved={refreshProfile}
              onDone={() => setEditing(false)}
            />
            <div className="mt-3">
              <MyAreaCard userId={profile.user_id} />
            </div>
          </>
        )}

        <Section title="Community">
          <ProfileConnections userId={profile.user_id} />
        </Section>

        <ProfileBusinessCard ownerId={profile.user_id} viewerIsOwner={isOwner} />

        <Section title="Garage">
          {currentGarageCars.length > 0 ? (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {currentGarageCars.map((car) => (
                <GarageCarTile
                  key={car.id}
                  username={profile.username}
                  car={car}
                  forSale={forSaleGarageCarIds.has(car.id)}
                  advertLabel={(() => {
                    const adverts = (activeListings ?? []).filter(
                      (listing) => listing.garage_car_id === car.id,
                    );
                    const hasSwap = adverts.some((listing) => listing.open_to_swaps);
                    const hasSale = adverts.some((listing) => !listing.open_to_swaps);
                    return hasSwap ? (hasSale ? "Sale or swap" : "For swap") : "For sale";
                  })()}
                />
              ))}
            </div>
          ) : (
            <p className="rounded-2xl bg-muted/50 px-4 py-8 text-center text-sm text-muted-foreground">
              No cars in the garage yet.
            </p>
          )}
          {previousGarageCars.length > 0 && (
            <div className="mt-5">
              <h3 className="mb-2 text-sm font-semibold text-muted-foreground">Previously owned</h3>
              <div className="-mx-4 flex snap-x gap-2.5 overflow-x-auto px-4 pb-2 [scrollbar-width:none]">
                {previousGarageCars.map((car) => (
                  <div key={car.id} className="w-36 shrink-0 snap-start">
                    <GarageCarTile username={profile.username} car={car} compact />
                  </div>
                ))}
              </div>
            </div>
          )}
          {isOwner && (
            <div className="mt-3">
              {adding ? (
                <AddCarForm
                  userId={user!.id}
                  onAdded={() => {
                    setAdding(false);
                    refreshGarage();
                    // Came from Sell or the "sell your car free" link: carry on to the advert.
                    if (takeSellAfterAdd()) {
                      const swapping = readPendingAdvertDetails()?.kind === "swap";
                      toast.success("Car added. Now let's finish your advert.");
                      void navigate({
                        to: "/sell",
                        search: { garageCarId: undefined, ...(swapping ? { swap: true } : {}) },
                      });
                    }
                  }}
                  onCancel={() => setAdding(false)}
                />
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <Button onClick={() => setAdding(true)}>+ Add a car</Button>
                  {currentGarageCars.length > 0 && (
                    <PostingIdentitySwitcher
                      userId={user!.id}
                      username={profile.username}
                      activeGarageCarId={profile.active_garage_car_id}
                      cars={currentGarageCars}
                    />
                  )}
                </div>
              )}
            </div>
          )}
        </Section>

        {(activeListings?.length ?? 0) > 0 && (
          <Section title="Sale & swap adverts">
            <div className="grid gap-3 sm:grid-cols-2">
              {activeListings?.map((listing) => (
                <Link
                  key={listing.id}
                  to="/marketplace/$listingId"
                  params={{ listingId: listing.id }}
                  className="min-w-0 overflow-hidden rounded-lg border border-border bg-card transition-colors hover:border-primary"
                >
                  <div className="aspect-video overflow-hidden bg-muted">
                    {listing.photos?.[0] && (
                      <img
                        src={listing.photos[0]}
                        alt={listing.title}
                        loading="lazy"
                        className="size-full object-cover"
                      />
                    )}
                  </div>
                  <div className="space-y-1 p-3">
                    <p className="text-xs font-semibold text-muted-foreground">
                      {listing.open_to_swaps ? "For swap" : "For sale"}
                    </p>
                    <p className="break-words font-medium">{listing.title}</p>
                    <p className="break-words text-sm font-semibold">
                      {listing.open_to_swaps
                        ? swapValueLabel(listing.price)
                        : listing.price != null
                          ? `£${listing.price.toLocaleString("en-GB")}`
                          : "Price on request"}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </Section>
        )}

        <Section title="Activity">
          {isOwner && social && (
            <div className="mb-4 inline-flex rounded-full border border-border p-0.5 text-sm">
              {(["posts", "saved"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActivityTab(tab)}
                  className={`rounded-full px-4 py-1 font-medium transition-colors ${activityTab === tab ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"}`}
                >
                  {tab === "posts" ? "Posts" : "Saved"}
                </button>
              ))}
            </div>
          )}
          {activityTab === "saved" && isOwner && social ? (
            <div className="space-y-4">
              {savedPosts?.map((post) => (
                <PostCard key={post.id} post={post} liked={savedLikedIds?.has(post.id) ?? false} />
              ))}
              {savedPosts?.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  Nothing saved yet. Tap the bookmark on any post to keep it here.
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {posts?.map((post) => (
                <PostCard key={post.id} post={post} liked={likedPostIds?.has(post.id) ?? false} />
              ))}
              {posts?.length === 0 && (
                <p className="text-sm text-muted-foreground">No posts yet.</p>
              )}
            </div>
          )}
        </Section>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-8 border-t border-border pt-6">
      <h2 className="mb-3 text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function EditProfileForm({
  profile,
  onSaved,
  onDone,
}: {
  profile: Profile;
  onSaved: () => void;
  onDone: () => void;
}) {
  const [persona, setPersona] = useState<Profile["persona"]>(profile.persona);
  const [bio, setBio] = useState(profile.bio ?? "");
  const extraSocials = useExtraSocialsFeature();
  const [socialLinks, setSocialLinks] = useState<Partial<Record<SocialPlatformKey, string>>>(() =>
    Object.fromEntries(
      SOCIAL_PLATFORMS.map((p) => [
        p.key,
        socialInputValue((profile as Record<string, unknown>)[p.key] as string | null),
      ]),
    ),
  );
  const [saving, setSaving] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const links: Partial<Record<SocialPlatformKey, string | null>> = {};
    for (const platform of SOCIAL_PLATFORMS) {
      if (platform.extra && !extraSocials) continue;
      const value = (socialLinks[platform.key] ?? "").trim();
      const url = value ? normaliseSocial(platform, value) : null;
      if (value && !url) {
        toast.error(`That ${platform.label} username or link doesn't look right.`);
        return;
      }
      links[platform.key] = url;
    }
    setSaving(true);
    try {
      await updateProfile(profile.user_id, {
        persona,
        bio: bio.trim() || null,
        ...links,
      });
      onSaved();
      onDone();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save profile");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSave}
      className="mt-4 space-y-3 rounded-lg border border-border bg-card p-4"
    >
      <Field label="I'm a…">
        <select
          value={persona}
          onChange={(e) => setPersona(e.target.value as Profile["persona"])}
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
        >
          {Object.entries(PERSONA_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Bio">
        <textarea
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          maxLength={160}
          rows={3}
          placeholder="Tell people a little about you"
          className="w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-sm"
        />
        <p className="mt-1 text-right text-xs text-muted-foreground">{bio.length}/160</p>
      </Field>
      <SocialLinksEditor
        values={socialLinks}
        onChange={(key, value) => setSocialLinks((prev) => ({ ...prev, [key]: value }))}
      />
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={saving}
          className="rounded-md bg-primary px-4 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
        >
          {saving ? "Saving…" : "Save"}
        </button>
        <Link
          to="/settings"
          className="rounded-md border border-input px-4 py-1.5 text-sm font-medium hover:bg-accent"
        >
          Account settings
        </Link>
      </div>
    </form>
  );
}

function AddCarForm({
  userId,
  onAdded,
  onCancel,
}: {
  userId: string;
  onAdded: () => void;
  onCancel: () => void;
}) {
  const [catalogSelection, setCatalogSelection] = useState<VehicleCatalogSelection>(
    EMPTY_VEHICLE_CATALOG_SELECTION,
  );
  const [nickname, setNickname] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [generation, setGeneration] = useState("");
  const [year, setYear] = useState("");
  const [spec, setSpec] = useState("");
  const [trim, setTrim] = useState("");
  const [engine, setEngine] = useState("");
  const [horsepower, setHorsepower] = useState("");
  const [mileage, setMileage] = useState("");
  const [color, setColor] = useState("");
  const [fuelType, setFuelType] = useState<GarageCar["fuel_type"]>(null);
  const [transmission, setTransmission] = useState<GarageCar["transmission"]>(null);
  const [bio, setBio] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const [saving, setSaving] = useState(false);

  const vehicleReady =
    !!catalogSelection.make.trim() &&
    !!catalogSelection.model.trim() &&
    (!catalogSelection.makeId ||
      (!!catalogSelection.modelId &&
        !!catalogSelection.derivativeId &&
        !!catalogSelection.powertrainId &&
        !!catalogSelection.engine));
  const detailsReady = vehicleReady && !!nickname.trim();
  const currentStep = reviewing ? 3 : vehicleReady ? 2 : 1;

  function handleReview(e: React.FormEvent) {
    e.preventDefault();
    if (detailsReady) setReviewing(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const make = catalogSelection.make;
    const model = catalogSelection.model;
    if (!make.trim() || !model.trim() || !nickname.trim()) return;
    setSaving(true);
    try {
      await addGarageCar({
        userId,
        make: make.trim(),
        model: model.trim(),
        nickname: nickname.trim(),
        photoUrl: photoUrl.trim() || undefined,
        catalogMakeId: catalogSelection.makeId || undefined,
        catalogModelId: catalogSelection.modelId || undefined,
        catalogDerivativeId: catalogSelection.derivativeId || undefined,
        catalogPowertrainId: catalogSelection.powertrainId || undefined,
        generation: generation.trim() || undefined,
        year: year ? Number(year) : undefined,
        spec: spec.trim() || undefined,
        trim: trim.trim() || undefined,
        engine: engine.trim() || undefined,
        horsepower: horsepower ? Number(horsepower) : undefined,
        mileage: mileage ? Number(mileage) : undefined,
        color: color.trim() || undefined,
        fuelType: fuelType || undefined,
        transmission: transmission || undefined,
        bio: bio.trim() || undefined,
      });
      onAdded();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't add car");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={reviewing ? handleSubmit : handleReview}
      className="space-y-5 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6"
    >
      <div>
        <h2 className="text-xl font-bold">Add a car</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Build the car in order, check it, then add it to your garage.
        </p>
      </div>

      <AddCarProgress currentStep={currentStep} />

      {!reviewing && (
        <>
          <VehicleCatalogPicker
            value={catalogSelection}
            onChange={(next) => {
              setCatalogSelection(next);
              setTrim(next.derivative);
              setEngine(next.engine);
              setFuelType(
                next.fuelTypeCode
                  ? garageFuelTypeForCatalogFuel(next.fuelTypeCode)
                  : modelPowertrain(next.make, next.model),
              );
            }}
          />

          {vehicleReady && (
            <section className="space-y-4 rounded-2xl border border-border bg-muted/20 p-4 sm:p-5">
              <div>
                <h3 className="font-semibold">Additional information</h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  Give the car a name. Everything else here is optional.
                </p>
              </div>
              <Field label="Car name">
                <input
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  required
                  autoFocus
                  placeholder="e.g. My daily, Track car or Bluey"
                  className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm"
                />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <ImageUploadField
                  label="Car photo"
                  userId={userId}
                  value={photoUrl}
                  onChange={setPhotoUrl}
                />
                <Field label="Year">
                  <input
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    type="number"
                    min="1886"
                    max="2100"
                    placeholder="e.g. 2018"
                    className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm"
                  />
                </Field>
                <Field label="Generation">
                  <input
                    value={generation}
                    onChange={(e) => setGeneration(e.target.value)}
                    placeholder="e.g. Mk7"
                    className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm"
                  />
                </Field>
                <Field label="Horsepower">
                  <input
                    value={horsepower}
                    onChange={(e) => setHorsepower(e.target.value)}
                    type="number"
                    min="0"
                    placeholder="e.g. 245"
                    className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm"
                  />
                </Field>
                <Field label="Mileage">
                  <input
                    value={mileage}
                    onChange={(e) => setMileage(e.target.value)}
                    type="number"
                    min="0"
                    placeholder="e.g. 45000"
                    className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm"
                  />
                </Field>
                <Field label="Colour">
                  <input
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    placeholder="e.g. Frozen Black"
                    className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm"
                  />
                </Field>
                <Field label="Transmission">
                  <select
                    value={transmission ?? ""}
                    onChange={(e) =>
                      setTransmission((e.target.value || null) as GarageCar["transmission"])
                    }
                    className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm"
                  >
                    <option value="">—</option>
                    {Object.entries(TRANSMISSION_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Spec notes">
                  <input
                    value={spec}
                    onChange={(e) => setSpec(e.target.value)}
                    placeholder="e.g. Performance Pack, DSG"
                    className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm"
                  />
                </Field>
                <div className="sm:col-span-2">
                  <Field label="About the car">
                    <textarea
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      rows={3}
                      placeholder="Tell people what makes this car yours…"
                      className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm"
                    />
                  </Field>
                </div>
              </div>
            </section>
          )}
        </>
      )}

      {reviewing && (
        <CarReview
          selection={catalogSelection}
          nickname={nickname}
          photoUrl={photoUrl}
          year={year}
          generation={generation}
          trim={trim}
          engine={engine}
          horsepower={horsepower}
          mileage={mileage}
          color={color}
          fuelType={fuelType}
          transmission={transmission}
          spec={spec}
          bio={bio}
        />
      )}

      <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={reviewing ? () => setReviewing(false) : onCancel}
          className="rounded-xl border border-input px-4 py-2.5 text-sm font-medium hover:bg-accent"
        >
          {reviewing ? "Back to edit" : "Cancel"}
        </button>
        <button
          type="submit"
          disabled={saving || !detailsReady}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving && <Loader2 className="size-4 animate-spin" />}
          {saving ? "Adding your car…" : reviewing ? "Yes, add this car" : "Review car"}
        </button>
      </div>
    </form>
  );
}

function AddCarProgress({ currentStep }: { currentStep: number }) {
  return (
    <ol className="grid grid-cols-3 gap-2" aria-label="Add car progress">
      {["Vehicle", "Details", "Review"].map((label, index) => {
        const step = index + 1;
        const complete = step < currentStep;
        const active = step === currentStep;
        return (
          <li key={label} className="text-center">
            <div
              className={`mx-auto mb-1.5 flex size-8 items-center justify-center rounded-full text-xs font-bold ${
                complete || active
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              {complete ? <CheckCircle2 className="size-4" /> : step}
            </div>
            <span className={`text-xs ${active ? "font-semibold" : "text-muted-foreground"}`}>
              {label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function CarReview({
  selection,
  nickname,
  photoUrl,
  year,
  generation,
  trim,
  engine,
  horsepower,
  mileage,
  color,
  fuelType,
  transmission,
  spec,
  bio,
}: {
  selection: VehicleCatalogSelection;
  nickname: string;
  photoUrl: string;
  year: string;
  generation: string;
  trim: string;
  engine: string;
  horsepower: string;
  mileage: string;
  color: string;
  fuelType: GarageCar["fuel_type"];
  transmission: GarageCar["transmission"];
  spec: string;
  bio: string;
}) {
  const details = [
    ["Year", year],
    ["Generation", generation],
    ["Trim", trim !== selection.derivative ? trim : ""],
    ["Engine", engine],
    ["Fuel", fuelType ? FUEL_TYPE_LABELS[fuelType] : ""],
    ["Transmission", transmission ? TRANSMISSION_LABELS[transmission] : ""],
    ["Power", horsepower ? `${horsepower} hp` : ""],
    ["Mileage", mileage ? `${Number(mileage).toLocaleString()} miles` : ""],
    ["Colour", color],
    ["Spec", spec],
  ].filter((detail) => detail[1]);

  return (
    <section className="space-y-5">
      <div className="text-center">
        <CheckCircle2 className="mx-auto size-10 text-primary" />
        <h3 className="mt-2 text-xl font-bold">Is everything okay here?</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Check the details before adding the car.
        </p>
      </div>
      <div className="overflow-hidden rounded-2xl border border-border bg-muted/20">
        <div className="flex items-center gap-4 border-b border-border bg-card p-5">
          <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-border bg-white p-2">
            {photoUrl ? (
              <img src={photoUrl} alt="" className="size-full object-cover" />
            ) : (
              <CarLogo make={selection.make} className="size-14" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-sm text-muted-foreground">{nickname}</p>
            <h4 className="truncate text-lg font-bold">
              {selection.make} {selection.model}
            </h4>
            {selection.derivative && (
              <p className="mt-1 text-sm text-muted-foreground">{selection.derivative}</p>
            )}
          </div>
        </div>
        {details.length > 0 && (
          <dl className="grid gap-px bg-border sm:grid-cols-2">
            {details.map(([label, value]) => (
              <div key={label} className="bg-card px-4 py-3">
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="mt-0.5 text-sm font-medium">{value}</dd>
              </div>
            ))}
          </dl>
        )}
        {bio && <p className="border-t border-border bg-card p-4 text-sm">{bio}</p>}
      </div>
    </section>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium">{label}</span>
      {children}
    </label>
  );
}
