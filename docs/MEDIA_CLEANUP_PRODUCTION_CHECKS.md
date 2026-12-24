# D2 media cleanup — production compatibility (read-only proof needed)

Status: **held**. SQL step 70 (`0116`) is NOT applied. Live read-only results (Vale, 11:51) are reflected below. Nothing here removes
files, changes a scheduler, provider, storage setting or live data.

Run `scripts/readonly-checks/d2_media_cleanup_metadata.sql` on live as an
admin SQL query. It is one `READ ONLY` transaction that rolls back, with a
20s statement timeout, and returns catalog facts and **counts only** — no
paths, URLs, user ids, names or emails. It was tested on a throwaway
Postgres 16 with a fake storage schema, where it flagged every problem
planted below.

## Open gaps and what each check decides

| Gap | Check | D2 can go ahead only if |
| --- | --- | --- |
| Storage ownership after the account is deleted | C1, C2, C3, C6 | `owner_id` (text, no FK) is set on the member's files, so ownership still reads correctly after `auth.users` is deleted. If only `owner` (uuid) is set and C2 shows `ON DELETE SET NULL`, the later recheck sees "not owned" and keeps the file (safe, but nothing is cleaned). `RESTRICT`/`NO ACTION` would block account deletion entirely; `CASCADE` would remove storage rows before queueing. |
| Every column that can point at a file | C7 vs `private.media_reference_targets()` | **Built.** Besides the 25 known media columns, every text/array/JSON column in a public table whose name contains url/photo/image/media/avatar/cover/logo/icon/path/thumb/video/file/attachment is scanned at check time (covers all C7 extras, incl. `business_foundation_backup_20261115`, read only). Missing columns (live: `swap_proposals.offered_photo_url`) are skipped. Over-scanning only keeps more files. |
| Link formats (normalisation) | C6, C8 (live: all 0) | **Built, fail closed.** "In use" = the file name (`<uuid>.<ext>`) appears, case-insensitive, in the raw value or its percent-decoded form — so public, signed (`/object/sign/…?token=`), image-transform, raw path, `bucket:path`, encoded and name-only links all keep the file. A value that can't be decoded (bad `%` escape, not UTF-8) in a known media column, or anywhere that mentions storage, a supported bucket or the member's id, makes the whole batch `needs_review`: nothing removed. |
| Recheck right before removal | `media_cleanup_confirm` | **Built.** The worker calls it immediately before `remove()` with `{id, lease}`; under exclusive advisory locks on the member's id and each file's id it re-checks storage row present, owner + folder, every link, and the lease. Only confirmed files come back (status `removing`); everything else is settled (`kept_shared`, `not_owned`, `gone`, `needs_review`). The worker removes only those, and refuses to start a removal more than 60 s after the check. |
| Links added during removal | `media_ref_guard` trigger | **Built, narrow.** BEFORE INSERT/UPDATE only on the known media columns that exist; acts only when a link value changed and contains an id; takes shared locks on those ids and refuses (`MEDIA_REMOVED`) a link to a file in `removing`. Unrelated writes (likes, text, other members' uploads) never wait: tested. Cost ≈ 0.25 ms per inserted row. |
| Ownership change during removal | (residual) | Storage ownership/moves can only be changed by the service role after an account is deleted (members can only delete their own files). Re-checked at confirm; not lockable without touching the `storage` schema, which D2 does not do. |
| `private.delete_account` body | C9 | **Gate.** 0116 rebuilds it from 0040, which reads `profiles.role`; the R1 preflight showed live `profiles` has no `role`. Before step 70, compare `pg_get_functiondef` with 0040; if it differs, 0116's copy must be re-based on the live body first. |
| Buckets in scope | C5 | The four D2 buckets exist; anything else is never touched. |
| No D2 objects yet; current delete function | C9 | D2 tables/functions absent; `delete_my_account` / `private.delete_account` shape noted, since 0116 replaces `private.delete_account`. |
| Who can delete storage today | C10 | Recorded only, so the service-role worker is the only new path. |

## Not part of these checks

No real account deletion, no storage listing of real files, no provider or
auth changes, no scheduler. The DM evidence decision stays deferred.
