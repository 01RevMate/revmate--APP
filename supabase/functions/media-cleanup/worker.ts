// Pure worker loop for media-cleanup, kept free of Deno/npm imports so it can
// be tested with fake storage (tests/media-cleanup.test.ts).
//
// The database decides what may be removed and what counts as removed:
//  claim   hands out due files (first check),
//  confirm re-checks ownership and every link under the member's lock right
//          before removal; only files it returns may be removed — anything
//          else (shared, not theirs, unreadable link, lease lost) is left,
//  report  marks done only if the storage record is really gone.
// This loop only moves the work along. If confirm fails, nothing is removed.

export const SUPPORTED_BUCKETS = ["post-images", "user-media", "group-images", "message-images"];

export type Claimed = { item_id: number; bucket: string; path: string; lease: string };
/** Fixed codes only: raw storage messages can contain paths or ids and are never sent or stored. */
export type ErrorCode = "not_removed" | "storage_error" | "unsupported_bucket" | "timeout";
export type Done = { id: number; lease: string };
export type Failure = { id: number; lease: string; code: ErrorCode };

export interface CleanupDeps {
  claim(limit: number): Promise<Claimed[]>;
  /** Final check right before removal; returns only the items that may go now. */
  confirm(items: Done[]): Promise<Done[]>;
  /** Storage API remove; resolves with the paths it says it removed. */
  remove(bucket: string, paths: string[]): Promise<string[]>;
  report(removed: Done[], failed: Failure[]): Promise<void>;
}

export type CleanupSummary = {
  claimed: number;
  removed: number;
  failed: number;
  /** Not confirmed at the final check (shared, not theirs, unreadable link or lease lost). */
  kept: number;
  batches: number;
};

export const errorCode = (e: unknown): ErrorCode => {
  const name = e instanceof Error ? `${e.name} ${e.message}` : String(e);
  return /timeout|timed out|aborted/i.test(name) ? "timeout" : "storage_error";
};

/** A removal must start within this long of the final check. */
export const CONFIRM_FRESH_MS = 60_000;

export async function runCleanup(
  deps: CleanupDeps,
  {
    batch = 50,
    maxBatches = 10,
    now = Date.now,
  }: { batch?: number; maxBatches?: number; now?: () => number } = {},
): Promise<CleanupSummary> {
  const sum: CleanupSummary = { claimed: 0, removed: 0, failed: 0, kept: 0, batches: 0 };
  for (let n = 0; n < maxBatches; n++) {
    const items = await deps.claim(Math.min(Math.max(batch, 1), 100));
    if (items.length === 0) break;
    sum.batches++;
    sum.claimed += items.length;
    const removed: Done[] = [];
    const failed: Failure[] = [];
    const byBucket = new Map<string, Claimed[]>();
    for (const it of items) {
      if (!SUPPORTED_BUCKETS.includes(it.bucket)) {
        failed.push({ id: it.item_id, lease: it.lease, code: "unsupported_bucket" });
        continue;
      }
      byBucket.set(it.bucket, [...(byBucket.get(it.bucket) ?? []), it]);
    }
    // Final check immediately before removal. Only confirmed files (same
    // lease) are removed; the rest were already settled by the database.
    let ok = new Set<string>();
    let confirmedAt = 0;
    const asked = [...byBucket.values()].flat();
    if (asked.length > 0) {
      // Timed from before the call, so a slow confirm counts against the limit.
      confirmedAt = now();
      const back = await deps.confirm(asked.map((i) => ({ id: i.item_id, lease: i.lease })));
      ok = new Set(back.map((d) => `${d.id}:${d.lease}`));
    }
    for (const [bucket, all] of byBucket) {
      const list = all.filter((i) => ok.has(`${i.item_id}:${i.lease}`));
      sum.kept += all.length - list.length;
      if (list.length === 0) continue;
      // Never start a removal long after the check: leave those files alone
      // (their lease runs out and they are checked again next run).
      if (now() - confirmedAt > CONFIRM_FRESH_MS) {
        sum.kept += list.length;
        continue;
      }
      try {
        const gone = new Set(
          await deps.remove(
            bucket,
            list.map((i) => i.path),
          ),
        );
        for (const it of list) {
          if (gone.has(it.path)) removed.push({ id: it.item_id, lease: it.lease });
          else failed.push({ id: it.item_id, lease: it.lease, code: "not_removed" });
        }
      } catch (e) {
        const code = errorCode(e);
        for (const it of list) failed.push({ id: it.item_id, lease: it.lease, code });
      }
    }
    // The database re-checks every "removed" one and records the real outcome.
    await deps.report(removed, failed);
    sum.removed += removed.length;
    sum.failed += failed.length;
  }
  return sum;
}
