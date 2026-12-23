import { useQuery } from "@tanstack/react-query";
import { DailyFindCard } from "@/components/DailyFind";
import { Link } from "@tanstack/react-router";
import { CalendarDays, Clapperboard, Crown, Swords, Trophy } from "lucide-react";
import { fetchActiveChallenge, fetchCarOfTheWeek } from "@/lib/engagement";
import { BATTLES_ENABLED } from "@/lib/features";
import { displayUsernameWithoutAt } from "@/lib/usernames";

/**
 * The strip under the feed filters: quick ways into Battles, Revs and Near
 * you, plus this week's challenge and last week's Car of the Week.
 */
export function FeedHighlights() {
  const { data: champion } = useQuery({
    queryKey: ["car-of-the-week"],
    queryFn: fetchCarOfTheWeek,
    staleTime: 10 * 60_000,
  });
  const { data: challenge } = useQuery({
    queryKey: ["active-challenge"],
    queryFn: fetchActiveChallenge,
    staleTime: 10 * 60_000,
  });
  const car = champion?.garage_cars;
  // Sponsor columns arrive with the money SQL (0064); older rows have none.
  const sponsor = (challenge ?? {}) as { sponsor_name?: string | null; prize?: string | null };

  return (
    <div className="space-y-3">
      <DailyFindCard />
      {challenge && (
        // One slim line: the challenge page has the detail and the button.
        <Link
          to="/c/$tag"
          params={{ tag: challenge.tag }}
          className="flex min-h-11 items-center gap-2 rounded-full bg-amber-500/10 px-3 text-sm"
        >
          <Trophy className="size-4 shrink-0 text-amber-600" aria-hidden />
          <span className="min-w-0 flex-1 truncate">
            <span className="font-semibold">{challenge.title}</span>{" "}
            <span className="text-amber-700 dark:text-amber-400">#{challenge.tag}</span>
            {sponsor.prize ? (
              <span className="text-muted-foreground"> · win {sponsor.prize}</span>
            ) : null}
            {sponsor.sponsor_name ? (
              <span className="text-muted-foreground"> · by {sponsor.sponsor_name}</span>
            ) : null}
          </span>
          <span className="shrink-0 text-xs font-semibold text-amber-700 dark:text-amber-400">
            Enter ›
          </span>
        </Link>
      )}

      {BATTLES_ENABLED && champion && car?.profiles && (
        <Link
          to="/u/$username/cars/$carId"
          params={{ username: car.profiles.username, carId: car.id }}
          className="flex items-center gap-3 overflow-hidden rounded-lg border border-yellow-500/40 bg-gradient-to-r from-yellow-500/15 to-transparent p-2 pr-3 hover:from-yellow-500/25"
        >
          {car.photo_url && (
            <img src={car.photo_url} alt="" className="size-14 shrink-0 rounded-md object-cover" />
          )}
          <div className="min-w-0">
            <p className="flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-yellow-700">
              <Crown className="size-3.5" fill="currentColor" /> Car of the Week
            </p>
            <p className="truncate text-sm font-semibold">
              {car.nickname} · {car.make} {car.model}
            </p>
            <p className="text-xs text-muted-foreground">
              {displayUsernameWithoutAt(car.profiles.username)} · {champion.wins} battle wins
            </p>
          </div>
        </Link>
      )}
    </div>
  );
}
