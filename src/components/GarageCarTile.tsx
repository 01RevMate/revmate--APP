import { Link } from "@tanstack/react-router";
import { Trophy, Tag } from "lucide-react";
import { CarLogo } from "@/components/CarLogo";
import { previousOwnershipLabel, type GarageCar } from "@/lib/garage";

/** Photo-led garage card used on member profiles. */
export function GarageCarTile({
  username,
  car,
  rank,
  forSale,
  advertLabel,
  compact,
}: {
  username: string;
  car: GarageCar;
  rank?: number | null;
  forSale?: boolean;
  advertLabel?: string;
  /** Smaller, muted card for previously owned cars. */
  compact?: boolean;
}) {
  const isPrevious = car.ownership_status === "previous";
  const makeModel = [car.make, car.model].filter(Boolean).join(" ");
  const title = car.nickname || makeModel || "Car";
  const subtitle = car.nickname ? makeModel : car.year ? String(car.year) : "";
  return (
    <div
      className="glow-card min-w-0 rounded-2xl"
      style={
        car.photo_url && !isPrevious
          ? ({ "--glow-src": `url(${JSON.stringify(car.photo_url)})` } as React.CSSProperties)
          : undefined
      }
    >
      <Link
        to="/u/$username/cars/$carId"
        params={{ username, carId: car.id }}
        className="group relative block min-w-0 overflow-hidden rounded-2xl bg-muted ring-1 ring-border/60 transition-transform active:scale-[0.98]"
      >
        <div
          className={`relative w-full bg-gradient-to-br from-slate-700 via-slate-900 to-black ${compact ? "aspect-[4/3]" : "aspect-[4/5]"}`}
        >
          {car.photo_url ? (
            <img
              src={car.photo_url}
              alt={`${makeModel}${car.nickname ? ` “${car.nickname}”` : ""}`}
              loading="lazy"
              className={`absolute inset-0 size-full object-cover transition-transform duration-300 group-hover:scale-[1.03] ${isPrevious ? "grayscale" : ""}`}
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center pb-8">
              <CarLogo
                make={car.make}
                className={`${compact ? "size-10" : "size-14"} rounded-2xl bg-white p-1.5 opacity-90`}
              />
            </div>
          )}

          <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-1 p-2">
            {forSale ? (
              <span className="flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[10px] font-semibold text-primary-foreground shadow">
                <Tag className="size-3" />
                {advertLabel ?? "For sale"}
              </span>
            ) : (
              <span />
            )}
            {rank ? (
              <span className="flex items-center gap-0.5 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur">
                <Trophy className="size-3 text-yellow-400" />#{rank}
              </span>
            ) : isPrevious && !compact ? (
              <span className="rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur">
                {previousOwnershipLabel(car)}
              </span>
            ) : null}
          </div>

          <div className="absolute inset-x-0 bottom-0 flex items-end gap-2 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-2.5 pt-10 text-white">
            {car.photo_url && (
              <CarLogo make={car.make} className="size-7 shrink-0 rounded-full bg-white p-0.5" />
            )}
            <div className="min-w-0">
              <p
                className={`truncate font-semibold leading-tight ${compact ? "text-xs" : "text-sm"}`}
              >
                {title}
              </p>
              {subtitle && <p className="truncate text-[11px] text-white/75">{subtitle}</p>}
            </div>
          </div>
        </div>
      </Link>
    </div>
  );
}
