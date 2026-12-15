import { useQuery } from "@tanstack/react-query";
import { Star } from "lucide-react";
import { BADGE_ORDER, BADGES, useBadges } from "@/lib/badges";
import { fetchProfileStats, unlockedAchievements } from "@/lib/achievements";
import { fetchSellerScore } from "@/lib/sellers";
import { EmojiIcon } from "@/components/EmojiIcon";

const PILL =
  "inline-flex shrink-0 items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs font-medium";

/**
 * Seller score, earned badges and achievements in one row that swipes sideways,
 * so a busy profile stays one line tall instead of a wall of pills.
 * Used on member profiles (u.$username).
 */
export function ProfileBadges({ userId }: { userId: string }) {
  const badges = useBadges(userId);
  const { data: stats } = useQuery({
    queryKey: ["profile-stats", userId],
    queryFn: () => fetchProfileStats(userId),
  });
  const { data: seller } = useQuery({
    queryKey: ["seller-score", userId],
    queryFn: () => fetchSellerScore(userId),
  });

  const have = new Set(badges.map((b) => b.badge));
  const earned = BADGE_ORDER.filter((code) => have.has(code)).map((code) => BADGES[code]!);
  const achievements = stats ? unlockedAchievements(stats) : [];
  const showSeller = !!seller && seller.listingsCount > 0;
  if (!showSeller && earned.length === 0 && achievements.length === 0) return null;

  return (
    <div
      className="filter-scroll -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      aria-label="Badges"
    >
      {showSeller && (
        <span
          className={PILL}
          title={`Based on ${seller.listingsCount} ${seller.listingsCount === 1 ? "listing" : "listings"}`}
        >
          <Star className="size-3.5 fill-amber-400 text-amber-400" aria-hidden />
          Seller {seller.score.toFixed(1)}
        </span>
      )}
      {earned.map((b) => (
        <span key={b.label} className={PILL} title={b.how}>
          <EmojiIcon emoji={b.emoji} className="size-3.5" />
          {b.label}
        </span>
      ))}
      {achievements.map((a) => (
        <span key={a.id} className={PILL} title={a.description}>
          <EmojiIcon emoji={a.emoji} className="size-3.5" />
          {a.name}
        </span>
      ))}
    </div>
  );
}
