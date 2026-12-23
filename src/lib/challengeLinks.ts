// Shareable challenge links: revmate.co.uk/c/stancesunday
// One page per hashtag challenge. It shows the challenge and the latest
// entries, and "Post your car" goes straight to the post box with the hashtag
// already in (guests sign up first, then land there).
// Visits count in Admin → Marketing as "ch-<tag>".

export type ChallengeIdea = {
  tag: string;
  title: string;
  /** One line for the banner and the share preview. */
  description: string;
  /** What to post, shown next to the button. */
  prompt: string;
};

// Ready-made challenges: Admin → Challenges sets one live in two taps, and
// each has its own share picture (public/og-ch-<tag>.png, scripts/og-cards.mjs).
export const CHALLENGE_IDEAS: ChallengeIdea[] = [
  {
    tag: "stancesunday",
    title: "Stance Sunday",
    description: "Show us your lowest, best-fitted stance.",
    prompt: "A side-on shot with the wheels in view works best.",
  },
  {
    tag: "cleancarfriday",
    title: "Clean Car Friday",
    description: "Fresh wash, fresh wax. Post the shine.",
    prompt: "Show the paint in the sun after a wash.",
  },
  {
    tag: "throwbackthursday",
    title: "Throwback Thursday",
    description: "Your old cars and first builds.",
    prompt: "Dig out an old photo and say what happened to it.",
  },
  {
    tag: "nightshots",
    title: "Night Shots",
    description: "Best photo of your car after dark.",
    prompt: "Street lights, neon, lights on. Hold the phone still.",
  },
  {
    tag: "firstcar",
    title: "First Car",
    description: "What was your first car? Show us.",
    prompt: "A photo if you have one, and one line on why you loved it.",
  },
  {
    tag: "dailydriver",
    title: "Daily Driver",
    description: "The car that does the miles. No shame.",
    prompt: "What it is, the miles on it and one thing you'd change.",
  },
  {
    tag: "projectcar",
    title: "Project Car",
    description: "Half-finished, on axle stands, in bits? Post it.",
    prompt: "Where it's at now and what's next.",
  },
  {
    tag: "beforeandafter",
    title: "Before & After",
    description: "Show what you've done to it.",
    prompt: "Two photos: how it came, how it is now.",
  },
  {
    tag: "enginebay",
    title: "Engine Bay",
    description: "Pop the bonnet. Clean or crusty, let's see it.",
    prompt: "Bonnet up, one clear shot, and what's been done.",
  },
  {
    tag: "sleeper",
    title: "Sleepers",
    description: "Looks standard, goes like stink.",
    prompt: "The boring outside, then what's hiding under it.",
  },
];

const TAG = /^[a-z][a-z0-9_]{1,39}$/;

/** "#StanceSunday " → "stancesunday", or null if it can't be a tag. */
export function cleanChallengeTag(raw: string): string | null {
  const tag = raw.trim().replace(/^#/, "").toLowerCase();
  return TAG.test(tag) ? tag : null;
}

export function findChallengeIdea(tag: string): ChallengeIdea | null {
  return CHALLENGE_IDEAS.find((c) => c.tag === tag) ?? null;
}

export function challengePath(tag: string): string {
  return `/c/${tag}`;
}

/** Share picture: the challenge's own card, or the general challenge card. */
export function challengeImage(tag: string): string {
  return findChallengeIdea(tag) ? `/og-ch-${tag}.png` : "/og-challenge.png";
}

/** How a challenge link shows in Admin → Marketing. */
export function challengeCampaign(tag: string): string {
  return `ch-${tag}`.slice(0, 40);
}

/** Where "Post your car" goes: the home post box, hashtag already in. */
export function challengeComposeHref(tag: string): string {
  return `/?view=community&compose=true&tag=${tag}`;
}
