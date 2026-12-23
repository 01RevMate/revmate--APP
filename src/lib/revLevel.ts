// The words for each band of the rev meter (src/components/RevMeter.tsx).
export type RevLevel = { word: string; tone: string; stroke: string };

/** The words for each band, shared so every meter reads the same. */
export function revLevel(score: number): RevLevel {
  if (score >= 90) return { word: "Full revs", tone: "text-emerald-600", stroke: "#10b981" };
  if (score >= 70) return { word: "Revving", tone: "text-emerald-600", stroke: "#22c55e" };
  if (score >= 40) return { word: "Warming up", tone: "text-amber-600", stroke: "#f59e0b" };
  return { word: "Idling", tone: "text-red-600", stroke: "#ef4444" };
}

/**
 * How likely a post is to get noticed: photos matter most, then a few words,
 * the car and a hashtag. Only a nudge in the post box, nothing is required.
 */
export function postStrength(p: { text: string; photos: number; video: boolean; car: boolean }): {
  score: number;
  tip: string | null;
} {
  const words = p.text.trim().length;
  const media = p.video || p.photos > 0;
  const parts = [
    { done: media, points: 45, tip: "Add a photo: posts with one get far more likes" },
    { done: p.video || p.photos >= 3, points: 15, tip: "A few more photos (3+) rev it up" },
    { done: words >= 30, points: 20, tip: "Say a bit more about it" },
    { done: p.car, points: 10, tip: "Pick which car it's about" },
    {
      done: /(^|\s)#[a-z0-9_]{2,}/i.test(p.text),
      points: 10,
      tip: "Add a hashtag so people find it",
    },
  ];
  const score = parts.reduce((s, x) => s + (x.done ? x.points : 0), 0);
  return { score, tip: parts.find((x) => !x.done)?.tip ?? null };
}
