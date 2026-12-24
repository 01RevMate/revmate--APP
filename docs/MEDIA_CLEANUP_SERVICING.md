# Media cleanup: automatic servicing plan (D2, SQL step 70)

Status: **plan only.** Nothing here is scheduled, deployed or run. Step 70 is
not applied. No real files have been deleted.

## What exists on the branch (`claude/media-cleanup`)

- `private.queue_media_cleanup(uid)` runs inside `private.delete_account`. It
  lists the deleted member's own files (uploaded by them **and** in their own
  folder, in the 4 supported buckets) into `private.media_cleanup_items`. The
  queue has no foreign key to the account, so it survives the deletion. At
  most 5,000 files are queued; more than that marks the job `needs_review`,
  never `done`.
- `public.media_cleanup_claim(limit ≤ 100)` (service role only) re-checks
  ownership and shared use for every file at claim time. It then hands out a
  10-minute lease with a fresh `lease` token per file (`FOR UPDATE SKIP
  LOCKED`).
- `public.media_cleanup_confirm(items)` (service role only) is the final
  check right before removal (see Ownership and references below).
- `public.media_cleanup_report(done, failed)` (service role only) accepts
  only `{id, lease}` pairs that match the current holder. Late reports from a
  worker whose lease ran out and was re-claimed are ignored. "Done" counts
  only if `storage.objects` no longer has the file. Failures back off
  2^attempts minutes (capped at 6 h) and become `failed` after 6 tries.
- Errors are fixed codes only (`not_removed`, `still_present`,
  `storage_error`, `unsupported_bucket`, `timeout`); a column CHECK enforces
  it. Raw storage messages, paths and ids are never stored, sent to admins or
  echoed by the edge function.
- The `media-cleanup` edge function (`verify_jwt = true`) runs a few bounded
  batches when an **admin** taps "Run cleanup" in Admin → People.

## Automatic servicing (proposed, needs approval)

Goal: files are removed without an admin remembering to tap, with no wider
access than today.

1. **Trigger.** Use a Supabase scheduled job (pg_cron + pg_net, or the
   dashboard's scheduled function) to call `media-cleanup` every 15 minutes.
   It only does work when something is due: a single claim returns nothing
   quickly.
2. **Narrow access for the scheduler.**
   - Add a new secret `MEDIA_CLEANUP_CRON_SECRET`, stored only as a
     function secret and in the scheduler's vault, never in `VITE_`
     variables or the repo.
   - The function accepts either an admin's JWT (as today) or an
     `x-cleanup-cron` header compared in constant time with that secret.
   - Nothing else changes: the service key stays inside the function, the
     claim/report RPCs stay service-role-only, and no browser or member can
     call them.
   - Rotate the secret by changing both places; an old value then fails
     closed (401).
3. **Bounds per run.**
   - At most 10 batches × 50 files.
   - A run stops early when a claim is empty.
   - Overlapping runs are safe: SKIP LOCKED plus lease tokens, proven by
     `scripts/sql-tests/media_cleanup_concurrency.test.mjs` on real
     Postgres 16.
4. **Ownership and references.**
   - Checked at claim and again by `media_cleanup_confirm` immediately
     before each removal, under per-id locks; only confirmed files are
     removed, never trusted from the queue or the worker.
   - Shared files (linked from any media/URL-like column, in any link
     format) are `kept_shared`; unreadable links make the batch
     `needs_review`; others' files are `not_owned`.
   - While a file is being removed, `media_ref_guard` refuses new links to it.
   - Removal is only through the Storage API (service role):
     `protect_objects_delete` blocks SQL deletes, and D2 never changes the
     `storage` schema.
5. **Monitoring.**
   - Admin → People shows counts, due-now and the top error codes.
   - A job that reaches `failed` or `needs_review` stays visible until an
     admin retries it or reviews it.
   - The member-facing wording already says photos are removed "shortly",
     never "done", unless the job is done.
6. **Kill switch.**
   - Unschedule the job.
   - Running the rollback (`0116_media_cleanup_down.sql`) also removes the
     RPCs, so no worker can remove anything.

## Release gates (all required before any of this goes live)

- Vale reviews this branch and plan; SQL step 70 is applied only with
  approval, after the read-only check in `PENDING_SQL.md`.
- First live run is admin-triggered on a single test account created for
  the purpose, never a real member's account.
- The scheduler and `MEDIA_CLEANUP_CRON_SECRET` are added only after that run
  is checked.
- No shared or other people's media is ever deleted; partial cleanup is never
  reported as complete.
