# D2 media cleanup — production compatibility (read-only proof needed)

Status: **held**. SQL step 70 (`0116`) is NOT applied. Nothing here removes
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
| Every column that can point at a file | C7 vs `private.media_reference_columns()` | Every C7 row is on the list or explained (not a storage file). A missing column means a shared file can look unused — the dangerous direction. |
| Link formats (normalisation) | C6 `names_needing_url_encoding`, C8 | `percent_encoded = 0` and `signed = 0` for columns holding these buckets' files, and file names need no encoding. "In use" is `strpos(value, raw path)`: a link stored as `a%20b.jpg` does **not** match the file `a b.jpg`, so the file would look unused. If any count is non-zero, D2 needs a normaliser (decode, strip `?token=`, take the path after `/object/(public|sign)/<bucket>/`) before it can run. |
| Recheck right before removal | (design, not a query) | The worker asks the database, per file and immediately before `remove()`, "still owned, still unused, lease still mine", and removes only what comes back confirmed. A lease alone doesn't stop a file that was shared after claiming from being deleted. Not built yet; D2 stays held until it is. |
| Buckets in scope | C5 | The four D2 buckets exist; anything else is never touched. |
| No D2 objects yet; current delete function | C9 | D2 tables/functions absent; `delete_my_account` / `private.delete_account` shape noted, since 0116 replaces `private.delete_account`. |
| Who can delete storage today | C10 | Recorded only, so the service-role worker is the only new path. |

## Not part of these checks

No real account deletion, no storage listing of real files, no provider or
auth changes, no scheduler. The DM evidence decision stays deferred.
