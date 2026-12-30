import { useRef, useState } from "react";
import { toast } from "sonner";
import {
  Trash2,
  Zap,
  Cog,
  Fuel,
  Palette,
  Plus,
  Heart,
  ThumbsDown,
  UserPlus,
  UserCheck,
  Trophy,
  Tag,
  Loader2,
  Undo2,
  Repeat,
  Image,
  BadgePoundSterling,
  Recycle,
  CarFront,
  HelpCircle,
} from "lucide-react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  addCarPhoto,
  addMod,
  dislikeGarageCar,
  fetchCarPhotos,
  fetchGarageCarRank,
  fetchMods,
  followGarageCar,
  hasDislikedGarageCar,
  hasFollowedGarageCar,
  hasLikedGarageCar,
  likeGarageCar,
  removeCarPhoto,
  removeGarageCar,
  removeMod,
  setGarageCarOwnershipStatus,
  undislikeGarageCar,
  unfollowGarageCar,
  updateGarageCar,
  unlikeGarageCar,
  previousOwnershipLabel,
  FUEL_TYPE_LABELS,
  MOD_CATEGORY_LABELS,
  TRANSMISSION_LABELS,
  type GarageCar,
  type GarageMod,
  type OwnershipEndReason,
} from "@/lib/garage";
import { fetchListingsForGarageCar } from "@/lib/listings";
import { createPost } from "@/lib/posts";
import { GarageCarCv } from "@/components/GarageCarCv";
import { ModelOwners } from "@/components/ModelOwners";
import { SwitchPostDialog } from "@/components/SwitchPostDialog";
import { uploadImage } from "@/lib/uploads";
import { GARAGE_PHOTO_ACCEPT, prepareGaragePhoto } from "@/lib/garagePhoto";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useAuthModal } from "@/hooks/useAuthModal";
import { CarLogo } from "@/components/CarLogo";
import { ShareCarCardButton } from "@/components/ShareCarCardButton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function GarageCarCard({
  car,
  isOwner,
  onRemoved,
}: {
  car: GarageCar;
  isOwner: boolean;
  onRemoved?: () => void;
}) {
  const { user } = useAuth();
  const { open: openAuthModal } = useAuthModal();
  const queryClient = useQueryClient();
  const [likeBusy, setLikeBusy] = useState(false);
  const [addingMod, setAddingMod] = useState(false);
  const [modTitle, setModTitle] = useState("");
  const [modDescription, setModDescription] = useState("");
  const [modCategory, setModCategory] = useState<NonNullable<GarageMod["category"]>>("other");
  const [shareToFeed, setShareToFeed] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoStatus, setPhotoStatus] = useState("");
  const [photoError, setPhotoError] = useState("");
  const photoBusy = useRef(false);
  const [mainPhotoBusy, setMainPhotoBusy] = useState<string | null>(null);
  const [statusBusy, setStatusBusy] = useState(false);
  const [removeDialogOpen, setRemoveDialogOpen] = useState(false);
  const [switchOpen, setSwitchOpen] = useState(false);
  const navigate = useNavigate();
  const photoInputRef = useRef<HTMLInputElement>(null);
  const isPrevious = car.ownership_status === "previous";

  const { data: mods } = useQuery({
    queryKey: ["garage-mods", car.id],
    queryFn: () => fetchMods(car.id),
  });

  const { data: liked, refetch: refetchLiked } = useQuery({
    queryKey: ["garage-car-liked", car.id, user?.id],
    enabled: !!user,
    queryFn: () => hasLikedGarageCar(car.id, user!.id),
  });

  const { data: disliked, refetch: refetchDisliked } = useQuery({
    queryKey: ["garage-car-disliked", car.id, user?.id],
    enabled: !!user,
    queryFn: () => hasDislikedGarageCar(car.id, user!.id),
  });

  const { data: followed, refetch: refetchFollowed } = useQuery({
    queryKey: ["garage-car-followed", car.id, user?.id],
    enabled: !!user,
    queryFn: () => hasFollowedGarageCar(car.id, user!.id),
  });

  const { data: rank } = useQuery({
    queryKey: ["garage-car-rank", car.id],
    queryFn: () => fetchGarageCarRank(car.id),
  });

  const { data: activeListing } = useQuery({
    queryKey: ["garage-car-listing", car.id],
    queryFn: () => fetchListingsForGarageCar(car.id),
  });
  const forSale = (activeListing?.length ?? 0) > 0;

  const [dislikeBusy, setDislikeBusy] = useState(false);
  const [followBusy, setFollowBusy] = useState(false);

  function invalidateReactions() {
    queryClient.invalidateQueries({ queryKey: ["garage-car-liked", car.id] });
    queryClient.invalidateQueries({ queryKey: ["garage-car-disliked", car.id] });
    queryClient.invalidateQueries({ queryKey: ["garage-car-rank", car.id] });
    queryClient.invalidateQueries({ queryKey: ["garage-car", car.id] });
  }

  async function toggleLike() {
    if (!user) {
      openAuthModal("Create a free account to like a build.");
      return;
    }
    setLikeBusy(true);
    try {
      if (liked) await unlikeGarageCar(car.id, user.id);
      else await likeGarageCar(car.id, user.id);
      refetchLiked();
      refetchDisliked();
      invalidateReactions();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't update like");
    } finally {
      setLikeBusy(false);
    }
  }

  async function toggleDislike() {
    if (!user) {
      openAuthModal("Create a free account to react to a build.");
      return;
    }
    setDislikeBusy(true);
    try {
      if (disliked) await undislikeGarageCar(car.id, user.id);
      else await dislikeGarageCar(car.id, user.id);
      refetchDisliked();
      refetchLiked();
      invalidateReactions();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't update dislike");
    } finally {
      setDislikeBusy(false);
    }
  }

  async function toggleFollow() {
    if (!user) {
      openAuthModal("Create a free account to follow a car.");
      return;
    }
    setFollowBusy(true);
    try {
      if (followed) await unfollowGarageCar(car.id, user.id);
      else await followGarageCar(car.id, user.id);
      refetchFollowed();
      queryClient.invalidateQueries({ queryKey: ["garage-car", car.id] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't update follow");
    } finally {
      setFollowBusy(false);
    }
  }

  const { data: photos } = useQuery({
    queryKey: ["garage-car-photos", car.id],
    queryFn: () => fetchCarPhotos(car.id),
  });

  function refreshPhotos() {
    queryClient.invalidateQueries({ queryKey: ["garage-car-photos", car.id] });
  }

  async function handlePhotoFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget;
    const file = input.files?.[0];
    if (!file || !user || !isOwner || photoBusy.current) return;
    photoBusy.current = true;
    setPhotoError("");
    setPhotoStatus("Preparing photo…");
    setUploadingPhoto(true);
    try {
      const prepared = await prepareGaragePhoto(file);
      setPhotoStatus("Uploading photo…");
      const url = await uploadImage("user-media", user.id, prepared);
      setPhotoStatus("Saving to your car…");
      await addCarPhoto(car.id, url);
      refreshPhotos();
      toast.success("Photo added to your car");
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Couldn't add photo. Check your connection and try again.";
      setPhotoError(message);
      toast.error(message);
    } finally {
      input.value = "";
      photoBusy.current = false;
      setUploadingPhoto(false);
      setPhotoStatus("");
    }
  }

  async function handleRemovePhoto(id: string) {
    try {
      await removeCarPhoto(id);
      refreshPhotos();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't remove photo");
    }
  }

  async function handleSetMainPhoto(photoUrl: string) {
    if (photoUrl === car.photo_url) return;
    setMainPhotoBusy(photoUrl);
    try {
      await updateGarageCar(car.id, { photo_url: photoUrl });
      queryClient.invalidateQueries({ queryKey: ["garage"] });
      queryClient.invalidateQueries({ queryKey: ["garage-car", car.id] });
      toast.success("Main photo updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't change the main photo");
    } finally {
      setMainPhotoBusy(null);
    }
  }

  function refreshMods() {
    queryClient.invalidateQueries({ queryKey: ["garage-mods", car.id] });
  }

  async function handleAddMod(e: React.FormEvent) {
    e.preventDefault();
    if (!modTitle.trim()) return;
    if (shareToFeed && !modDescription.trim()) {
      toast.error("Add a description before sharing this mod to the feed.");
      return;
    }
    try {
      await addMod(car.id, modTitle.trim(), modDescription.trim() || undefined, modCategory);
      if (shareToFeed && user) {
        await createPost({
          userId: user.id,
          body: `New mod on ${car.nickname}: ${modTitle.trim()} (${MOD_CATEGORY_LABELS[modCategory]})\n\n${modDescription.trim()}`,
          carId: car.car_id || undefined,
          postedAsGarageCarId: car.id,
          category: "modifications",
        });
        queryClient.invalidateQueries({ queryKey: ["feed"] });
      }
      setModTitle("");
      setModDescription("");
      setModCategory("other");
      setShareToFeed(false);
      setAddingMod(false);
      refreshMods();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't add mod");
    }
  }

  async function handleRemoveMod(id: string) {
    try {
      await removeMod(id);
      refreshMods();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't remove mod");
    }
  }

  async function handleDeleteCar() {
    if (
      !confirm(
        "Delete this car for good? Its photos, mods and likes will be lost. This can't be undone.",
      )
    ) {
      return;
    }
    try {
      await removeGarageCar(car.id);
      setRemoveDialogOpen(false);
      queryClient.invalidateQueries({ queryKey: ["garage"] });
      onRemoved?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't remove car");
    }
  }

  async function updateOwnershipStatus(
    status: GarageCar["ownership_status"],
    endReason: OwnershipEndReason | null = null,
  ) {
    setStatusBusy(true);
    try {
      await setGarageCarOwnershipStatus(car.id, status, endReason);
      setRemoveDialogOpen(false);
      // Sold or swapped (not scrapped/written off): offer to share old → new.
      if (status === "previous" && (endReason === "sold" || endReason === "other")) {
        setSwitchOpen(true);
      }
      queryClient.invalidateQueries({ queryKey: ["garage"] });
      queryClient.invalidateQueries({ queryKey: ["garage-car", car.id] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't update car");
    } finally {
      setStatusBusy(false);
    }
  }

  function handleForSale() {
    setRemoveDialogOpen(false);
    if (activeListing?.[0]) {
      navigate({ to: "/marketplace/$listingId", params: { listingId: activeListing[0].id } });
    } else {
      navigate({ to: "/sell", search: { garageCarId: car.id } });
    }
  }

  const title =
    [car.year, car.make, car.model].filter(Boolean).join(" ") +
    (car.generation ? ` (${car.generation})` : "");
  const stats = [
    { icon: Zap, label: "Power", value: car.horsepower ? `${car.horsepower} hp` : null },
    { icon: Cog, label: "Engine", value: car.engine },
    { icon: Fuel, label: "Fuel", value: car.fuel_type ? FUEL_TYPE_LABELS[car.fuel_type] : null },
    { icon: Palette, label: "Colour", value: car.color },
  ];
  return (
    <div
      className={`overflow-hidden rounded-3xl border bg-card ${isPrevious ? "border-border opacity-80" : forSale ? "border-blue-500 ring-1 ring-blue-500" : "border-border"}`}
    >
      <div className="relative aspect-[16/10] w-full bg-gradient-to-br from-slate-700 via-slate-900 to-black">
        {car.photo_url ? (
          <img
            src={car.photo_url}
            alt={`${car.nickname}, ${title}`}
            className={`size-full object-cover ${isPrevious ? "grayscale" : ""}`}
          />
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-3 pb-20">
            <CarLogo make={car.make} className="size-20 rounded-2xl bg-white p-2" />
            {isOwner && (
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                disabled={uploadingPhoto}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-white/90 px-4 text-sm font-semibold text-slate-900"
              >
                {uploadingPhoto ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Plus className="size-4" />
                )}
                Add a photo
              </button>
            )}
          </div>
        )}
        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
          <div className="flex flex-wrap gap-1.5">
            {forSale && (
              <span className="inline-flex items-center gap-1 rounded-full bg-blue-600 px-2.5 py-1 text-xs font-bold text-white">
                <Tag className="size-3.5" /> For sale
              </span>
            )}
            {isPrevious && (
              <span className="rounded-full bg-black/60 px-2.5 py-1 text-xs font-semibold text-white">
                {previousOwnershipLabel(car)}
              </span>
            )}
          </div>
          {rank && (
            <span className="inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-1 text-xs font-bold text-white">
              <Trophy className="size-3.5 text-yellow-400" /> #{rank}
            </span>
          )}
        </div>
        <div className="absolute inset-x-0 bottom-0 flex items-end gap-3 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-4 pt-12 text-white">
          {car.photo_url && (
            <CarLogo make={car.make} className="size-10 shrink-0 rounded-full bg-white p-1" />
          )}
          <div className="min-w-0">
            <p className="truncate text-xl font-bold leading-tight">{car.nickname}</p>
            <p className="truncate text-sm text-white/85">{title}</p>
          </div>
        </div>
      </div>

      <div className="p-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={toggleLike}
            disabled={likeBusy}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold ${liked ? "bg-red-500/10 text-red-500" : "bg-muted"}`}
            title="Like this car"
          >
            <Heart className="size-4" fill={liked ? "currentColor" : "none"} />
            {car.likes_count}
          </button>
          <button
            onClick={toggleDislike}
            disabled={dislikeBusy}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold ${disliked ? "bg-foreground text-background" : "bg-muted"}`}
            title="Dislike this car"
          >
            <ThumbsDown className="size-4" fill={disliked ? "currentColor" : "none"} />
            {car.dislikes_count}
          </button>
          {!isOwner && (
            <button
              onClick={toggleFollow}
              disabled={followBusy}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold ${followed ? "bg-primary text-primary-foreground" : "bg-muted"}`}
              title={followed ? "Unfollow this car" : "Follow this car"}
            >
              {followed ? <UserCheck className="size-4" /> : <UserPlus className="size-4" />}
              {followed ? "Following" : "Follow"} · {car.followers_count}
            </button>
          )}
          {!isPrevious && <ShareCarCardButton car={car} rank={rank} />}
          {isOwner && (
            <div className="ml-auto flex items-center gap-1">
              {isPrevious && user && (
                <button
                  onClick={() => setSwitchOpen(true)}
                  className="flex size-9 items-center justify-center rounded-full text-muted-foreground hover:bg-accent"
                  title="Share what you switched to"
                  aria-label="Share what you switched to"
                >
                  <Repeat className="size-4" />
                </button>
              )}
              {isPrevious && (
                <button
                  onClick={() => updateOwnershipStatus("current")}
                  disabled={statusBusy}
                  className="flex size-9 items-center justify-center rounded-full text-muted-foreground hover:bg-accent disabled:opacity-50"
                  title="Mark as currently owned"
                  aria-label="Mark as currently owned"
                >
                  <Undo2 className="size-4" />
                </button>
              )}
              <button
                onClick={() => setRemoveDialogOpen(true)}
                className="flex size-9 items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-destructive"
                title="Remove from garage"
                aria-label="Remove from garage"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          )}
        </div>

        <dl className="mt-4 grid grid-cols-4 divide-x divide-border rounded-2xl bg-muted/50 py-3 text-center">
          {stats.map(({ icon: Icon, label, value }) => (
            <div key={label} className="min-w-0 px-1">
              <Icon className="mx-auto size-4 text-primary" aria-hidden />
              <dd className="mt-1 truncate text-sm font-semibold">{value ?? "—"}</dd>
              <dt className="text-[11px] text-muted-foreground">{label}</dt>
            </div>
          ))}
        </dl>
        <GarageCarCv car={car} mods={mods?.length ?? 0} photos={photos?.length ?? 0} />
        {isOwner && !isPrevious && car.make && car.model && (
          <ModelOwners make={car.make} model={car.model} />
        )}
        {(car.trim || car.transmission || car.mileage != null || car.spec) && (
          <p className="mt-2 text-sm text-muted-foreground">
            {[
              car.trim,
              car.transmission ? TRANSMISSION_LABELS[car.transmission] : null,
              car.mileage != null ? `${car.mileage.toLocaleString()} miles` : null,
              car.spec,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        )}

        {isOwner &&
          !isPrevious &&
          (forSale && activeListing?.[0] ? (
            <Link
              to="/marketplace/$listingId"
              params={{ listingId: activeListing[0].id }}
              className="mt-3 inline-flex min-h-9 items-center rounded-full bg-blue-600 px-4 text-sm font-semibold text-white"
            >
              Manage this listing
            </Link>
          ) : (
            <Link
              to="/sell"
              search={{ garageCarId: car.id }}
              className="mt-3 inline-block text-sm font-semibold text-primary underline-offset-2 hover:underline"
            >
              List this car for sale
            </Link>
          ))}

        {car.bio && (
          <div className="mt-4 border-t border-border pt-3">
            <h3 className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              About
            </h3>
            <p className="text-sm">{car.bio}</p>
          </div>
        )}

        <div className="mt-4 border-t border-border pt-3">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Photos
            </h3>
            {isOwner && (
              <>
                <input
                  ref={photoInputRef}
                  type="file"
                  accept={GARAGE_PHOTO_ACCEPT}
                  className="hidden"
                  onChange={handlePhotoFileSelected}
                />
                <button
                  onClick={() => photoInputRef.current?.click()}
                  disabled={uploadingPhoto}
                  className="text-muted-foreground hover:text-foreground disabled:opacity-50"
                  title="Add photo"
                >
                  {uploadingPhoto ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Plus className="size-4" />
                  )}
                </button>
              </>
            )}
          </div>
          {isOwner && (
            <p className="mb-2 text-xs text-muted-foreground">
              Photos up to 50 MB. Large still photos are optimised where possible and hidden
              location details are removed.
            </p>
          )}
          {photoStatus && (
            <p role="status" className="mb-2 text-xs text-muted-foreground">
              {photoStatus}
            </p>
          )}
          {photoError && (
            <p role="alert" className="mb-2 text-xs text-destructive">
              {photoError}
            </p>
          )}
          {photos && photos.length > 0 ? (
            <div className="no-scrollbar -mx-4 flex snap-x gap-2 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0">
              {photos.map((photo) => (
                <div
                  key={photo.id}
                  className="group relative aspect-[4/3] w-60 shrink-0 snap-start overflow-hidden rounded-2xl bg-muted sm:w-auto"
                >
                  <img src={photo.photo_url} alt="" className="size-full object-cover" />
                  {isOwner && (
                    <>
                      <button
                        onClick={() => handleSetMainPhoto(photo.photo_url)}
                        disabled={photo.photo_url === car.photo_url || mainPhotoBusy !== null}
                        title={
                          photo.photo_url === car.photo_url
                            ? "Current main photo"
                            : "Use as main photo"
                        }
                        className="absolute bottom-1 left-1 inline-flex items-center gap-1 rounded bg-black/70 px-2 py-1 text-[10px] font-medium text-white disabled:cursor-default disabled:opacity-80"
                      >
                        {mainPhotoBusy === photo.photo_url ? (
                          <Loader2 className="size-3 animate-spin" />
                        ) : (
                          <Image className="size-3" />
                        )}
                        {photo.photo_url === car.photo_url ? "Main photo" : "Make main"}
                      </button>
                      <button
                        onClick={() => handleRemovePhoto(photo.id)}
                        className="absolute right-1 top-1 rounded bg-black/60 p-1 text-white opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100"
                        title="Remove photo"
                      >
                        <Trash2 className="size-3" />
                      </button>
                    </>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No photos yet.</p>
          )}
        </div>

        {(mods?.length ?? 0) > 0 && (
          <ul className="mt-3 space-y-1.5 border-t border-border pt-3">
            {mods?.map((mod: GarageMod) => (
              <li key={mod.id} className="flex items-start justify-between gap-2 text-sm">
                <div>
                  <span className="font-medium">{mod.title}</span>
                  {mod.category && (
                    <span className="ml-1.5 rounded-full bg-muted px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-muted-foreground">
                      {MOD_CATEGORY_LABELS[mod.category]}
                    </span>
                  )}
                  {mod.description && (
                    <span className="text-muted-foreground"> — {mod.description}</span>
                  )}
                </div>
                {isOwner && (
                  <button
                    onClick={() => handleRemoveMod(mod.id)}
                    className="shrink-0 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}

        {isOwner && (
          <div className="mt-3 border-t border-border pt-3">
            {addingMod ? (
              <form onSubmit={handleAddMod} className="space-y-2">
                <input
                  value={modTitle}
                  onChange={(e) => setModTitle(e.target.value)}
                  placeholder="Mod title, e.g. Coilovers"
                  className="w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm"
                  autoFocus
                />
                <select
                  value={modCategory}
                  onChange={(e) =>
                    setModCategory(e.target.value as NonNullable<GarageMod["category"]>)
                  }
                  className="w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm"
                >
                  {Object.entries(MOD_CATEGORY_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
                <input
                  value={modDescription}
                  onChange={(e) => setModDescription(e.target.value)}
                  placeholder="Details (required to share to the feed)"
                  className="w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm"
                />
                <label className="flex items-center gap-2 text-xs text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={shareToFeed}
                    onChange={(e) => setShareToFeed(e.target.checked)}
                  />
                  Share this mod to the feed
                </label>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90"
                  >
                    Save mod
                  </button>
                  <button
                    type="button"
                    onClick={() => setAddingMod(false)}
                    className="rounded-md border border-input px-3 py-1.5 text-xs font-medium hover:bg-accent"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <button
                onClick={() => setAddingMod(true)}
                className="text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                + Add a mod
              </button>
            )}
          </div>
        )}
      </div>

      {isOwner && user && switchOpen && (
        <SwitchPostDialog
          open={switchOpen}
          onOpenChange={setSwitchOpen}
          oldCar={car}
          userId={user.id}
        />
      )}
      {isOwner && (
        <Dialog open={removeDialogOpen} onOpenChange={setRemoveDialogOpen}>
          <DialogContent className="sm:max-w-sm">
            <DialogHeader>
              <DialogTitle>What happened to {car.nickname}?</DialogTitle>
              <DialogDescription>
                Sold, scrapped and written-off cars move to Previously owned, so you keep their
                photos, mods and likes.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-2">
              {!isPrevious && (
                <RemoveReasonButton
                  icon={Tag}
                  label="It's for sale"
                  description={forSale ? "Manage your listing" : "List it on the marketplace"}
                  onClick={handleForSale}
                  disabled={statusBusy}
                />
              )}
              <RemoveReasonButton
                icon={BadgePoundSterling}
                label="Sold"
                selected={isPrevious && car.ownership_end_reason === "sold"}
                onClick={() => updateOwnershipStatus("previous", "sold")}
                disabled={statusBusy}
              />
              <RemoveReasonButton
                icon={Recycle}
                label="Scrapped"
                selected={isPrevious && car.ownership_end_reason === "scrapped"}
                onClick={() => updateOwnershipStatus("previous", "scrapped")}
                disabled={statusBusy}
              />
              <RemoveReasonButton
                icon={CarFront}
                label="Written off"
                selected={isPrevious && car.ownership_end_reason === "written_off"}
                onClick={() => updateOwnershipStatus("previous", "written_off")}
                disabled={statusBusy}
              />
              <RemoveReasonButton
                icon={HelpCircle}
                label="Swapped / other"
                description="No longer mine"
                selected={isPrevious && car.ownership_end_reason === "other"}
                onClick={() => updateOwnershipStatus("previous", "other")}
                disabled={statusBusy}
              />
            </div>
            <button
              onClick={handleDeleteCar}
              disabled={statusBusy}
              className="mt-1 flex items-center justify-center gap-1.5 text-xs font-medium text-destructive hover:underline disabled:opacity-50"
            >
              <Trash2 className="size-3.5" />
              Added by mistake? Delete permanently
            </button>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

function RemoveReasonButton({
  icon: Icon,
  label,
  description,
  selected,
  disabled,
  onClick,
}: {
  icon: typeof Zap;
  label: string;
  description?: string;
  selected?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors hover:bg-accent disabled:opacity-50 ${selected ? "border-primary ring-1 ring-primary" : "border-border"}`}
    >
      <Icon className="size-4 shrink-0 text-primary" />
      <span>
        <span className="block text-sm font-medium">{label}</span>
        {description && <span className="block text-xs text-muted-foreground">{description}</span>}
      </span>
    </button>
  );
}
