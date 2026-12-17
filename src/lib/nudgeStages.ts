// One gentle prompt at a time, in stages, per member on this device:
//   1. The feed: nothing is asked while they first look around.
//   2. Notifications: a small banner once they've done something (posted an
//      advert) or after a couple of minutes on the feed.
//   3. Add to Home Screen: a small banner on a later day, once notifications
//      have been answered (or aren't possible here).
// Never two different prompts in one visit. Stored in localStorage only.

/** "share" is the day-after card asking a seller to share their advert (listingShare.ts). */
export type NudgeKind = "push" | "install" | "share";

export type NudgeState = {
  firstSeenAt: number | null;
  activeAt: number | null;
  activeReason: "advert" | null;
  pushDoneAt: number | null;
};

export const EMPTY_NUDGES: NudgeState = {
  firstSeenAt: null,
  activeAt: null,
  activeReason: null,
  pushDoneAt: null,
};

export const PUSH_AFTER_MS = 2 * 60 * 1000;
export const INSTALL_AFTER_MS = 20 * 60 * 60 * 1000;

export function nextNudge(
  state: NudgeState,
  ctx: {
    now: number;
    pushWanted: boolean;
    installWanted: boolean;
    shownThisVisit: NudgeKind | null;
  },
): NudgeKind | null {
  const firstSeen = state.firstSeenAt ?? ctx.now;
  if (ctx.pushWanted) {
    if (ctx.shownThisVisit && ctx.shownThisVisit !== "push") return null;
    return state.activeAt != null || ctx.now - firstSeen >= PUSH_AFTER_MS ? "push" : null;
  }
  if (!ctx.installWanted) return null;
  if (ctx.shownThisVisit && ctx.shownThisVisit !== "install") return null;
  const since = Math.max(firstSeen, state.pushDoneAt ?? 0);
  return ctx.now - since >= INSTALL_AFTER_MS ? "install" : null;
}

const key = (userId: string) => `revmate:nudges:${userId}`;
const VISIT_KEY = "revmate:nudge-this-visit";

export function readNudges(userId: string): NudgeState {
  try {
    const raw = JSON.parse(
      localStorage.getItem(key(userId)) ?? "null",
    ) as Partial<NudgeState> | null;
    if (!raw || typeof raw !== "object") return { ...EMPTY_NUDGES };
    const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
    return {
      firstSeenAt: num(raw.firstSeenAt),
      activeAt: num(raw.activeAt),
      activeReason: raw.activeReason === "advert" ? "advert" : null,
      pushDoneAt: num(raw.pushDoneAt),
    };
  } catch {
    return { ...EMPTY_NUDGES };
  }
}

export function writeNudges(userId: string, patch: Partial<NudgeState>): NudgeState {
  const next = { ...readNudges(userId), ...patch };
  try {
    localStorage.setItem(key(userId), JSON.stringify(next));
  } catch {
    /* Private browsing: prompts just follow the defaults. */
  }
  return next;
}

/** They did something real (e.g. posted an advert): notifications are worth offering now. */
export function markMemberActive(userId: string, reason: "advert") {
  writeNudges(userId, { activeAt: Date.now(), activeReason: reason });
}

export function shownThisVisit(): NudgeKind | null {
  try {
    const v = sessionStorage.getItem(VISIT_KEY);
    return v === "push" || v === "install" ? v : null;
  } catch {
    return null;
  }
}

export function rememberShownThisVisit(kind: NudgeKind) {
  try {
    sessionStorage.setItem(VISIT_KEY, kind);
  } catch {
    /* Fine without it. */
  }
}
