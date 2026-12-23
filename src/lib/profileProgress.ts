/**
 * Profile completion: a few steps, shown one at a time. "Joined" counts as
 * done straight away, so nobody starts at zero.
 */
export type ProgressStep = {
  id: "joined" | "photo" | "car" | "car_photo" | "bio" | "post" | "socials";
  label: string;
  why: string;
  done: boolean;
};

export function profileSteps(input: {
  avatarUrl: string | null | undefined;
  bio: string | null | undefined;
  socials: (string | null | undefined)[];
  cars: { photo_url?: string | null; ownership_status?: string | null }[];
  postCount: number;
}): ProgressStep[] {
  const current = input.cars.filter((c) => c.ownership_status !== "previous");
  return [
    { id: "joined", label: "Join RevMate", why: "", done: true },
    {
      id: "car",
      label: "Add your car",
      why: "People follow cars, not just names.",
      done: current.length > 0,
    },
    {
      id: "photo",
      label: "Add a profile photo",
      why: "Faces get far more replies.",
      done: !!input.avatarUrl,
    },
    {
      id: "car_photo",
      label: "Add a photo of your car",
      why: "Your car shows up in Same Brand and the leaderboard.",
      done: current.some((c) => !!c.photo_url),
    },
    {
      id: "bio",
      label: "Write a short bio",
      why: "One line about you and your car.",
      done: !!input.bio?.trim(),
    },
    {
      id: "post",
      label: "Make your first post",
      why: "Say hi. New members' first posts get a boost.",
      done: input.postCount > 0,
    },
    {
      id: "socials",
      label: "Link Instagram or TikTok",
      why: "Let people find your car content.",
      done: input.socials.some((s) => !!s?.trim()),
    },
  ];
}

export function progressPercent(steps: ProgressStep[]) {
  return Math.round((steps.filter((s) => s.done).length / steps.length) * 100);
}

export function nextStep(steps: ProgressStep[]) {
  return steps.find((s) => !s.done) ?? null;
}
