# Pending SQL — not yet applied

SQL that has been committed but **not yet run** on the live database. Run
each item in order, then move it to the "Applied" section with the date.

The app is built to keep working before each item runs — new features
simply stay hidden until their SQL is in place.

**Quickest way:** the file below is ready to run in the `sql-to-run/`
folder. `LOVABLE_PENDING_SQL_PROMPT.md` has copy-and-paste Lovable prompts.

## Pending

Not applied and not on main (held on their own branches, do not run):
step 69 delete-account re-sign-in (`claude/delete-reauth`, 0115), step 70
deleted members' files (`claude/media-cleanup`, 0116), and the OAuth state
guard (`claude/oauth-state-guard`, no SQL). None of these has run live.

## Applied

### 74. 18-or-over tick instead of date of birth — applied 2026-12-31

Run once through Lovable's migration tool, recorded as
`drizzle/migrations/0099_adults_only_tick_step_74.sql` (byte-identical to
`sql-to-run/applied/74_adults_only_tick.sql`). Adds `accept_terms()` (agree to
the Terms with no date of birth), lets `private.record_signup_consents()` save
an email sign-up's agreement without one, and makes `private.is_known_adult()`
(and `public_profile` / `public_profile_handles`) count a member who has
agreed to the Terms, so new members still show on shared links. Saved dates of
birth and `record_consents()` are untouched; no rows changed.

### 73. Business messaging — applied 2026-12-30

Run once on the live database from commit `f875ac8c` through Lovable's
migration tool, unchanged; recorded as
`drizzle/migrations/0098_apply_business_chat_step_73.sql` (byte-identical to
the ready-to-run copy and to `0119_business_chat.sql`, SHA-256
`ec6350cc3e209465e3d0c0e996c1e06cb537e8acf054050bb1f176bb8fc9286a`). Before:
the account, age and block helpers existed and no business-chat tables or
functions did. After: `business_chat_ready()` returns true; private
`business_chat_threads` and `business_chat_messages` exist with RLS on, no
policies, no anon/authenticated table grants and 0 rows; the seven other public RPCs
are SECURITY DEFINER with an empty search path and execute for signed-in
members only (readiness: anon and signed-in, invoker); the three private
helpers have no anon/authenticated execute. Personal conversations (13) and
messages (44) and businesses (1, active 1) unchanged; no rows written. Rollback
`drizzle/migrations/0119_business_chat_down.sql` was not run. Not published by
this run.

### 72. Business multi-service search — applied 2026-12-30

Run once on the live database from commit `e0d9869e` through Lovable's
migration tool, unchanged; recorded as
`drizzle/migrations/0097_apply_business_multiservice_step_72.sql` (byte-identical
to the ready-to-run copy). Before: `search_businesses_v2` body MD5
`ccf08c983e19972bb0e8b17c33a7e377`, SECURITY INVOKER, no
`business_service_categories`. After: `business_service_categories(text[])`
exists (immutable, invoker, MD5 `e16cbf9d8e7b891134274d77fbe38747`, execute for
anon/authenticated only); `search_businesses_v2` keeps its one signature, stays
SECURITY INVOKER, MD5 `6ab48ad734aa9bbe4bafa7ee59a7ec23`. Businesses 1, active 1,
unchanged; no rows written. Not published by this run.

### 71. Report profiles, comments and stories — applied 2026-12-24

Run once at 11:49 UK on the live database from commit `da43a845` (now main) (file blob
`8b0f9df8d540365eda09daf24ab0a6c4870efcb5`; migration and ready-to-run copy
identical); the transaction succeeded and no member data was touched. Checked
afterwards: `public.content_reports` exists and is empty, RLS on, anon cannot
select, members select only through the reporter/admin policies, members
cannot insert or update directly; `report_content`, `admin_content_reports`
and `admin_review_content_report` are owned by postgres, SECURITY DEFINER with
an empty search_path, not executable by anon, executable by authenticated
(admin checks inside). Do not run again. File moved to
`sql-to-run/applied/71_content_reports.sql`. Rollback:
`drizzle/migrations/0117_content_reports_down.sql`.

What it added (as committed):
New `public.content_reports` (RLS: reporters see their own, admins see all;
no direct inserts/updates), `report_content()` (server works out who is
reported; public content only, with the same visibility as the live read
policies: profiles as 0014, stories as 0033 (live, author active, no block
either way), comments only on public, non-group, published posts; anything
else = "Not found"; no self-reports; one per item; 10 a day, serialised per
reporter with a transaction lock), and admin-only `admin_content_reports()`
(previews only while the item is still public: a comment while its post is
published, public, not in a group and both people are active; a story while
live and its author active; otherwise just a reason code such as `ended` or
`private`, never the text, media or link; a profile shows only its existing
`username` — live `profiles` has no `display_name`; the report stays actionable) /
`admin_review_content_report()`. No private messages are read or stored.
Needs branch `claude/public-reports`. Tested in a disposable database
(`tests/content-reports.test.ts`) and for parallel requests on a throwaway
Postgres 16 (`scripts/sql-tests/content_reports_concurrency.test.mjs`). Independent of
steps 69 and 70. Rollback: `drizzle/migrations/0117_content_reports_down.sql`.

### 68. Protect Posts whitespace fix — applied 2026-12-24

Run once at 01:19 UK after a read-only check confirmed the live function matched 0031. Do not run again. File moved to `sql-to-run/applied/68_moderation_whitespace.sql`. Rollback: `drizzle/migrations/0114_moderation_whitespace_down.sql`.

### 67. Breaking cars — applied 2026-12-24

File moved to `sql-to-run/applied/67_breaking.sql`. Rollback: `drizzle/migrations/0113_breaking_down.sql`.

### 66. Phone buzz limits opt-in — applied 2026-12-23

### 65. Car condition badge — applied 2026-12-23

### 64. Phone push limits — applied 2026-12-23

### 63. Growth batch — applied 2026-12-23

### 61. Advert to offer counts — applied 2026-12-23

- 2026-12-22: Admin Analytics (0106, step 60) and analytics accuracy and
  timing (0108, step 62), run by hand in the SQL editor. Files moved to
  `sql-to-run/applied/`.

### K3. Admin → People details (step 59)

- File: `drizzle/migrations/0105_admin_people.sql` (`sql-to-run/applied/59_admin_people.sql`).
  Rollback: `drizzle/migrations/0105_admin_people_down.sql`.
- Added: 2026-12-20. Applied: 2026-12-20 (run by hand in the SQL editor).
- Needed by: Admin → People showing where each member came from, last
  sign-in, garage and advert counts and message activity. Before it runs the
  page still lists everyone with their last active day and a note to run this.
- Adds one read-only admin function, `admin_people_overview` (admins only).
  Message activity is counts and the last sent time; message text is never
  read. Nothing is stored or changed. Safe to re-run. Tested on an in-memory Postgres.
- Free to run yourself: Lovable Cloud → Database → SQL editor, paste the file, Run.


### K2. Suggested Swaps (step 58)

- File: `drizzle/migrations/0104_suggested_swaps.sql` (`sql-to-run/applied/58_suggested_swaps.sql`).
  Rollback: `drizzle/migrations/0104_suggested_swaps_down.sql` (adverts untouched).
- Added: 2026-12-20. Applied: 2026-12-20 (run by hand in the SQL editor).
- Needed by: Suggested Swaps on an owner's own live swap advert (admins only
  while `SUGGESTED_SWAPS_ENABLED` in `src/lib/features.ts` is false) and
  Admin → Marketing → "Suggested swaps" counts. Before it runs the section
  simply doesn't show.
- Adds two private tables with no direct access: `listing_swap_prefs` (what
  each owner confirmed they'd take, tied to their advert wording) and
  `swap_suggestion_events` (daily totals only, no member ids). Functions:
  `save_my_swap_prefs` / `get_my_swap_prefs` (owner only), `suggest_swaps`
  (owner only, up to 3 two-way matches, public advert fields only),
  `note_swap_suggestion` (adds one to a daily total) and
  `admin_swap_suggestion_stats` (admins only). Nothing existing changes and
  nothing is sent to anyone. Safe to re-run. Tested on an in-memory Postgres.
- Free to run yourself: Lovable Cloud → Database → SQL editor, paste the file, Run.


### K1. Why adverts come down (step 57)

- File: `drizzle/migrations/0103_advert_end_reasons.sql` (`sql-to-run/applied/57_advert_end_reasons.sql`).
  Rollback: `drizzle/migrations/0103_advert_end_reasons_down.sql` (adverts untouched).
- Added: 2026-12-20. Applied: 2026-12-20 (run by hand in the SQL editor).
- Needed by: the one-tap "Why is it coming down?" reasons when ending an advert,
  Admin → Marketing → "Why adverts ended", and the "Taking a break" relist
  reminder. Before it runs, ending an advert works exactly as before; the
  reason just isn't saved.
- Adds one private table (`listing_end_reasons`, no direct access) and three
  functions: `record_listing_end` (owner saves the reason for their own ended
  advert), `send_my_relist_reminders` (one nudge 7 days after "Taking a break",
  skipped if the car is back on sale or gone) and `admin_listing_end_reasons`
  (admins only: counts and latest notes, never who). Nothing existing changes.
  Safe to re-run. Tested on an in-memory Postgres.
- Free to run yourself: Lovable Cloud → Database → SQL editor, paste the file, Run.


### J1. Google sign-ups show their campaign (step 56)

- Applied by the owner in the SQL editor on 19 December 2026.

- File: `drizzle/migrations/0102_google_signup_source.sql` (`sql-to-run/applied/56_google_signup_source.sql`).
- Added: 2026-12-19
- Needed by: Admin → Marketing sign-ups for people who join with "Continue
  with Google". Nothing breaks before it runs; those sign-ups just show as
  "(none)".
- Adds one function, `save_my_signup_source` (a brand-new account, first 2
  days, saves its campaign once into `signup_sources`).

### I1. Invite friends (step 55)

- Applied by the owner in the SQL editor on 19 December 2026.

- File: `drizzle/migrations/0101_invites.sql` (`sql-to-run/applied/55_invites.sql`).
- Added: 2026-12-19
- Needed by: Menu → Invite friends (the friends-joined count) and Admin →
  Promote → Top inviters. Invite links work before it runs; joins are
  counted once it has run (a new member's app tries again next time).
- Adds one table (`invites`, nobody reads it directly) and three functions:
  `claim_invite` (a brand-new account credits the friend who invited them,
  once, never themselves), `my_invites` (your count and newest friends) and
  `admin_top_inviters`. Awards Recruiter (3 friends) and RevMate Ambassador
  (10) badges. Nothing existing changes. Safe to re-run. Tested on an
  in-memory Postgres.
- Free to run yourself: Lovable Cloud → Database → SQL editor, paste the file, Run.

### H1. RevMate Team inbox

- File: `drizzle/migrations/0100_team_inbox.sql` (`sql-to-run/applied/54_team_inbox.sql`).
- Added and applied: 2026-12-19 (run by the owner in the SQL editor).
- Needed by: Admin → Team inbox and the "RevMate Team" chat in Messages. Until
  it runs, the admin page says it isn't switched on and members don't see the
  chat. Nothing else changes.
- Adds three new tables (`team_messages`, `team_broadcasts`, `team_preferences`)
  that nobody can read directly, plus functions for admins (send to one member
  or a group, inbox, thread, recent group messages) and members (read, reply,
  mute group messages). Members 16+ only; members never see which admin wrote;
  5 group messages a day at most. Existing messages are untouched. Safe to
  re-run. Tested on an in-memory Postgres.
- Free to run yourself: Lovable Cloud → Database → SQL editor, paste the file, Run.

### S1. Security hardening (step 53)

- File: `drizzle/migrations/0096_security_hardening_step_53.sql` (`sql-to-run/applied/53_security_hardening.sql`).
- Added and applied: 2026-12-18 (applied by Lovable, unchanged).
- Banned or removed admins lose admin access; seller complaints can only be
  filed as "open"; members only trigger meet reminders for their own meets; an
  admin can't pick their own post as a challenge winner; a sale's buyer can only
  be chosen through "pick the buyer"; and each phone notification is authorised
  by a single-use code from the database (`send-push` redeployed to match).
  Nothing is deleted; safe to re-run.

### G1. Same Brand feed: adverts for every make in your garage

- File: `drizzle/migrations/0099_same_brand_adverts.sql` (`sql-to-run/applied/52_same_brand_adverts.sql`).
- Added and applied: 2026-12-18 (run by the owner in the SQL editor).
- Needed by: Home → Same Brand (and My Car) → For Sale. Before it runs, adverts
  only match through the car they were "posted as", so a member with a BMW and a
  VW can miss BMW adverts. The new brand chips still work; they just show fewer
  adverts until this runs.
- Replaces one function, `community_feed`, with the same version plus an extra
  match on the advert's own make/model. Still runs with the viewer's own
  permissions, so post visibility, blocks and For Sale rules are unchanged.
  Nothing is deleted; safe to re-run. Tested on an in-memory Postgres.
- Free to run yourself: Lovable Cloud → Database → SQL editor, paste the file, Run.

### G1. Safe usernames for new accounts (Google sign-in)

- File: `drizzle/migrations/0098_safe_new_user_usernames.sql` (`sql-to-run/applied/51_safe_new_user_usernames.sql`).
- Added and applied: 2026-12-17 (run by the owner in the SQL editor).
- Needed by: "Continue with Google". Without it, a Google account would get the
  start of its email address as its public username, and sign-up fails if that
  name is taken.
- Only replaces `public.handle_new_user()`: a chosen username is kept as before;
  with none (or a taken one) the account gets a random `@driver12345`. The email
  is never used. No data changed; safe to re-run. Tested on an in-memory Postgres.
- Free to run yourself: Lovable Cloud → Database → SQL editor, paste the file, Run.

### F1. Post and advert stats (shares and link visits)

- File: `drizzle/migrations/0097_content_stats.sql` (`sql-to-run/applied/50_content_stats.sql`).
- Added and applied: 2026-12-17 (run by the owner in the SQL editor).
- Needed by: the stats icon on your own posts and adverts. Until this runs the
  sheet still opens and shows views, saves, likes, comments and reposts; people
  reached, shares and link visits appear once it has run.
- Adds two count-only tables (`content_shares`, `content_link_visits`), two
  indexes, and three functions: `record_content_share`,
  `record_content_link_visit` and `my_content_stats` (owner only, returns
  nothing for anyone else's post or advert). Nothing existing is changed or
  deleted; safe to re-run. Tested on an in-memory Postgres.
- Free to run yourself: Lovable Cloud → Database → SQL editor, paste the file, Run.

### E1. Browse Cars fill-in (car info and common faults for 45 pages)

- Files: `sql-to-run/applied/49_browse_cars_fill.sql` (run), `sql-to-run/applied/49_browse_cars_check.sql` (read-only check, run before and after).
- Added and applied: 2026-12-17 (run by the owner in the SQL editor, in 4 parts). Research notes per batch: `docs/browse-cars-research/`.
- Data only, no schema: UPDATEs car info (years, body, engines, summary, source) on 45 EXISTING car pages, and
  INSERTs 176 editorial faults with source links. Never deletes; a fault is skipped if the page already has one
  with the same title, so it's safe to run twice. Each of the 4 batches stops and undoes itself if a page isn't found exactly once.
- Tested on an in-memory Postgres with the 45 pages: 45 updated, 176 faults added, a second run added nothing.
- After running, `49_browse_cars_check.sql` should show page_found = 1 and info_ok = true for all 45, and 176 faults with source 'editorial' and last_checked 2026-12-16 (the live table had 284 faults in total afterwards, as other pages already had faults).
- Free to run yourself: Lovable Cloud → Database → SQL editor, paste the file, Run.

### D1. Admin: delete accounts for good, and see who has phone notifications on

- File: `drizzle/migrations/0096_admin_delete_and_push_status.sql`; ready-to-run copy: `sql-to-run/applied/48_admin_delete_and_push_status.sql`.
  Rollback: `drizzle/migrations/0096_admin_delete_and_push_status_down.sql`.
- Applied: 2026-12-17 (run by the owner in the SQL editor, no errors).
- Adds `admin_delete_account` (removed/banned accounts only, never yourself or another admin; reuses the existing erasure) and `admin_push_status` (device counts only). No data changed.

### C1. Twenty-four-hour post editing

- Files: `drizzle/migrations/0094_apply_post_edit_window_step_47.sql` and `0095_harden_post_edit_window_step_47.sql`; final ready-to-run copy: `sql-to-run/applied/47_post_edit_window.sql`.
- Applied: 2026-12-15. Types regenerated automatically.
- Adds an optional edited timestamp and protects member-facing post content after the author's 24-hour edit window. The original publish time cannot be reset by a member. Deletion, moderation, counters and fault-resolution workflows keep their existing rules.
- Verified live: the column and trigger exist; a recent post edited successfully, an expired post edit was rejected, and a publish-time reset was rejected. No existing posts were changed by the update.

### B1. No first-day wait before adding a business

- File: `drizzle/migrations/0090_business_remove_first_day_wait.sql` (`sql-to-run/43_business_remove_first_day_wait.sql`).
  Rollback: `drizzle/migrations/0090_business_remove_first_day_wait_down.sql` (puts the wait back, touches no data).
- Added: 2026-12-11. Recorded in the Drizzle journal, so Lovable runs it on the live database when this draft is
  accepted; no separate run is needed unless the draft is discarded.
- Replaces `private.guard_business_insert()` without the "New accounts can add a business after their first day"
  check. Unchanged: confirmed email required, up to 3 businesses, new businesses start as private drafts on the
  listing tier and still need manual approval, signed-out/admin handling. No tables, rows, policies or grants change.
- Until it runs, brand-new members still see the first-day message when they try to add a business.
- Confirmed in place on 2026-12-15 (the live `private.guard_business_insert()` has no first-day check).

### G3. "Get a fixed-price quote" slot on fault pages (growth foundations)

- File: `drizzle/migrations/0085_fault_quote_deal_slot.sql` (`sql-to-run/38_fault_quote_deal_slot.sql`).
  Rollback: `drizzle/migrations/0085_fault_quote_deal_slot_down.sql`.
- Added: 2026-11-22.
- Adds a `faults` placement to Deals and a starter BookMyGarage deal that is **switched off**, pointing at
  its normal website. Don't switch it on until it carries your tracking link (Admin → Money → Deals).
  Anything shown is labelled "Ad" and hidden for Plus members. Until this runs, the slot simply doesn't show.
- Confirmed applied: its `sql-to-run/` file is in `sql-to-run/applied/`.

### G2. Fault library schema (growth foundations, run before importing any faults)

- File: `drizzle/migrations/0084_fault_library_schema.sql` (`sql-to-run/37_fault_library_schema.sql`).
  Rollback (deletes nothing): `drizzle/migrations/0084_fault_library_schema_down.sql`.
- Added: 2026-11-22.
- Adds the `editorial` fault source and two columns on `car_faults`: `cost_source_url` and `last_checked`.
- **Effect on the live site once the new code is deployed:** car pages only show a cost range when
  `cost_source_url` is set, so the 11 AI-written cost ranges stop showing (the text stays) until sourced.
  This applies even before this SQL runs.
- The fault drafts in `data/fault-library/` are imported separately, after Jordan has reviewed them:
  `bun run faults:validate`, then `bun run faults:import` (see `data/fault-library/README.md`).
- Confirmed applied: its `sql-to-run/` file is in `sql-to-run/applied/`.

### G1. Fault search that scales and matches words (growth foundations)

- File: `drizzle/migrations/0083_search_issue_posts.sql` (`sql-to-run/36_search_issue_posts.sql`).
  Rollback (touches no posts): `drizzle/migrations/0083_search_issue_posts_down.sql`.
- Added: 2026-11-22.
- Adds `search_issue_posts()` (database filter by make/model/part, word-based full-text matching on the post
  and its fix, fixed posts first, paged) and a GIN index on fault posts. `SECURITY INVOKER`, so the existing
  signed-out rules (adults only, no groups) still apply.
- Until it runs, `/issues` keeps working with its earlier method (newest 300 fault posts, filtered in the
  browser) and the word-search box stays hidden (`useIssueSearchFeature()` in `src/lib/features.ts`).
- Confirmed applied: its `sql-to-run/` file is in `sql-to-run/applied/`.

### 0. Business foundation: approvals, tiers, follows, photo checks (Phase 1)

- File: `drizzle/migrations/0080_business_foundation.sql` (`sql-to-run/33_business_foundation.sql`).
  Rollback that keeps all collected data: `drizzle/migrations/0080_business_foundation_down.sql`.
- Added: 2026-11-15. **APPLIED to the live database** (run through Lovable; confirmed by `business_*_ready()` returning `true`). Recorded 2026-11-23. The `business-phase-1` PR is merged.
- Adds the approval workflow (`draft → pending → approved / needs_changes / rejected / appealed`), suspension,
  listing/full tiers, reviewed edits to live businesses, personal-account follows (count only), photo review
  and photo reports, an approval log, and a snapshot table `business_foundation_backup_20261115`.
  Every business that is live today is kept online and marked as a legacy approval.
- The app checks `business_foundation_ready()` and treats anything other than `true` as off. It returns `true` now.
- Confirmed applied: its `sql-to-run/` file is in `sql-to-run/applied/`.

### 0b. Business trust and safety (Phase 2, needs 0080 first)

- File: `drizzle/migrations/0081_business_trust_safety.sql` (`sql-to-run/34_business_trust_safety.sql`).
  Rollback that keeps all collected data: `drizzle/migrations/0081_business_trust_safety_down.sql`.
- Added: 2026-11-15. **APPLIED to the live database** (run through Lovable; confirmed by `business_*_ready()` returning `true`). Recorded 2026-11-23. The `business-phase-2` PR is merged.
- Adds smoothed ratings and a trust level calculated in the database, upheld-only report counts, review flags
  (new accounts, same-company email, bursts) that go to an admin queue and never suspend anyone, per-review
  reports, owner appeals, daily limits on reviews and reports, and a confirmed-email / day-old-account rule for
  creating a business. Snapshot of the old numbers: `business_trust_backup_20261115`.
- The app checks `business_trust_ready()`. It returns `true` now.
- Confirmed applied: its `sql-to-run/` file is in `sql-to-run/applied/`.

### 0c. Business discovery: search for every member (Phase 3, needs 0080 and 0081 first)

- File: `drizzle/migrations/0082_business_discovery.sql` (`sql-to-run/35_business_discovery.sql`).
  Rollback: `drizzle/migrations/0082_business_discovery_down.sql` (keeps the `serves_nationwide` column and data).
- Added: 2026-11-15. **APPLIED to the live database** (run through Lovable; confirmed by `business_*_ready()` returning `true`). Recorded 2026-11-23. The `business-phase-3` PR is merged.
- Adds `search_businesses()` (ranked by relevance, closeness to the member's area and trust, never by payment;
  only approved, non-suspended businesses) and a "serves nationwide" option for businesses.
- The app checks `business_discovery_ready()`. It returns `true` now.
- Confirmed applied: its `sql-to-run/` file is in `sql-to-run/applied/`.

- 2026-12-15: Business notifications applied from `sql-to-run/46_business_notifications.sql`, recorded by Lovable as `drizzle/migrations/0093_apply_business_notifications_step_46.sql`. Every statement was unchanged; the migration runner supplied the transaction in place of the file's `BEGIN`/`COMMIT` wrapper. Types regenerated; `SELECT public.business_notifications_ready();` returned `true`; `send-push` redeployed. Original SQL moved unchanged to `sql-to-run/applied/46_business_notifications.sql`.

- 2026-12-15: Business service areas applied exactly from `sql-to-run/44_business_service_areas.sql`, recorded by Lovable as `drizzle/migrations/0092_apply_business_service_areas_step_44.sql` (same SQL as the unjournaled `drizzle/migrations/0091_business_service_areas.sql`; rollback is still `0091_business_service_areas_down.sql`). Types regenerated; `SELECT public.business_service_areas_ready();` returned `true`. The directory was empty, so no existing listing changed. Original SQL moved unchanged to `sql-to-run/applied/44_business_service_areas.sql`.

- 2026-12-15: Charger check-ins applied exactly from `sql-to-run/45_charger_reports.sql`, recorded by Lovable as `drizzle/migrations/0091_apply_charger_reports_step_45.sql`. Types regenerated; `SELECT public.charger_reports_ready();` returned `true`. Original SQL moved unchanged to `sql-to-run/applied/45_charger_reports.sql`.

- 2026-12-01: Phone push notifications switched on: push table/trigger were already live; notification keys stored as backend secrets, send-push deployed, database told where to send. The sender only pushes notifications under 5 minutes old to their own recipient (no shared password needed).

- 2026-11-30: `drizzle/migrations/0088_listing_damage_marks.sql` applied and column verified; optional bodywork damage dots and descriptions stored on existing adverts with unchanged access rules. Exact copy: `sql-to-run/applied/42_listing_damage_marks.sql`.

- 2026-11-30: `drizzle/migrations/0087_swap_saved_listing_photo.sql` applied; offering an existing car advert copies its first photo correctly for either database photo-array format. Ownership and all existing proposal checks unchanged. Exact copy: `sql-to-run/applied/41_swap_saved_listing_photo.sql`.

- 2026-11-30: `drizzle/migrations/0086_swap_invitation_photo.sql` applied; private swap invitations can include a member-owned uploaded photo through the existing proposal checks. Verified function presence and authenticated-only execution. Exact copy: `sql-to-run/applied/40_swap_invitation_photo.sql`.

- 2026-11-30: `drizzle/migrations/0085_private_swap_ratings.sql` applied; swap rating reads restricted to author/recipient, anonymous SELECT revoked, no data changed. Verified live policy and grants. Exact copy: `sql-to-run/applied/39_private_swap_ratings.sql`.

- 2026-10-20: member business management (0071) applied; owners can create unverified business profiles and manage public contact names and logos without changing ownership, verification, suspension or promotion.

- 2026-10-20: step 30 business profiles applied exactly as committed as
  `drizzle/migrations/0070_apply_business_profiles_step_30.sql`. Types
  regenerated; `SELECT count(*) FROM public.business_photos;` returned 0.
  Original moved unchanged to `sql-to-run/applied/30_business_profiles.sql`.

- 2026-10-20: steps 23–29 run together with the master Lovable prompt —
  launch kit (0063), money (0064), campaigns (0065), diagnosis & shops (0066),
  store (0067), auctions (0068), feed & badges (0069). Files moved to
  `sql-to-run/applied/`.
- Group icons (`sql-to-run/applied/22_group_icons.sql`, 0060) — applied by Lovable by 19 October 2026.

- 2026-10-05: remove location from posts — 0057 (`sql-to-run/20`). Found
  already applied to the live database by hand: `posts.latitude` /
  `posts.longitude`, `private.round_post_location()`, its trigger,
  `public.nearby_posts`, the `posts_location_adults_only` policy and the
  `posts_location_idx` index are all gone (verified via information_schema).
  The committed re-runnable copy therefore has nothing left to do; file
  moved to `sql-to-run/applied/`. Types regenerated — the only remaining
  location fields are on car_meets / nearby_meets (meet locations, kept on
  purpose). Build OK.

- 2026-10-05: security fixes — 0058/0059 (`sql-to-run/21`). Applied by
  Lovable exactly as committed: counter guard triggers on posts,
  garage_cars, car_meets, post_comments and stories with recounts;
  private.is_known_adult + anon_adults_only restrictive policies on nine
  tables; admin-only inserts on cars and car_faults; NOT VALID https checks
  on the three social link columns; public.is_admin revoked from anon.
  Types regenerated; build OK. File moved to `sql-to-run/applied/`.

- 2026-10-02: public profile pages — 0055/0056 (`sql-to-run/19`).
  Applied by Lovable and verified live: `public.public_profile(text)` and
  `public.public_profile_handles(int)` both callable with the public
  (signed-out) key; `profiles_username_ci_idx` present. File moved to
  `sql-to-run/applied/`.

- 2026-10-01: Buy & Sell upgrade (0051/0053, `sql-to-run/17`) and group
  covers + more social links (0052/0054, `sql-to-run/18`) — both applied by
  Lovable and verified live (tables, listing columns, RPCs, cover_url and
  the three new social link columns all present). Files moved to
  `sql-to-run/applied/`.

- 2026-10-01: live unread-message badge — 0047/0050 (`sql-to-run/15`).
  Added `messages` to Supabase Realtime and the `messages_unread_idx`
  index; verified `messages` is in the realtime publication.

- 2026-10-01: Speakers / Sound diagnostics category — 0048/0049
  (`sql-to-run/16`, now applied and moved to `sql-to-run/applied/`).
  Widened `posts_issue_system_check` to allow 'audio'.

- 2026-09-28 (second batch): announcements (0042), listing details (0043),
  RevMate News (0044), car care / diagnostics / For You (0045) and
  businesses & ads (0046) — `sql-to-run/applied/08`–`12`, run by hand in the
  SQL editor.

- 2026-09-28: marketplace (0035), group entry rules (0036) and age checks &
  consent (0037) — `sql-to-run/applied/05`–`07`. Lovable also recorded these
  as 0038–0040 and added 0041 (tighter car and fault submission rules).
- 2026-09-27: removal reason (0030/0034), social features (0031), engagement
  (0033) and the existing-profiles update — `sql-to-run/applied/01`–`04`.

- Applied: `drizzle/migrations/0083_listing_swaps.sql` (swap adverts).
