// Pure worker loop for media-cleanup, kept free of Deno/npm imports so it can
// be tested with fake storage (tests/media-cleanup.test.ts).
//
// The database decides what may be removed (media_cleanup_claim re-checks
// ownership and shared use) and what counts as removed (media_cleanup_report
// checks the storage record is gone). This loop only moves the work along.

export const SUPPORTED_BUCKETS = ["post-images", "user-media", "group-images", "message-images"];

export type Claimed = { item_id: number; bucket: string; path: string; lease: string };
/** Fixed codes only: raw storage messages can contain paths or ids and are never sent or stored. */
export type ErrorCode = "not_removed" | "storage_error" | "unsupported_bucket" | "timeout";
export type Done = { id: number; lease: string };
export type Failure = { id: number; lease: string; code: ErrorCode };

export interface CleanupDeps {
  claim(limit: number): Promise<Claimed[]>;
  /** Storage API remove; resolves with the paths it says it removed. */
  remove(bucket: string, paths: string[]): Promise<string[]>;
  report(removed: Done[], failed: Failure[]): Promise<void>;
}

export type CleanupSummary = { claimed: number; removed: number; failed: number; batches: number };

export const errorCode = (e: unknown): ErrorCode => {
  const name = e instanceof Error ? `${e.name} ${e.message}` : String(e);
  return /timeout|timed out|aborted/i.test(name) ? "timeout" : "storage_error";
};

export async function runCleanup(
  deps: CleanupDeps,
  { batch = 50, maxBatches = 10 }: { batch?: number; maxBatches?: number } = {},
): Promise<CleanupSummary> {
  const sum: CleanupSummary = { claimed: 0, removed: 0, failed: 0, batches: 0 };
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
    for (const [bucket, list] of byBucket) {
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
