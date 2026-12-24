# Lovable prompts — run outstanding RevMate SQL

Steps 1–12 in `sql-to-run/` have all been applied (the latest, 8–12, on 28
September 2026). Steps 15 (live unread badge), 16 (Speakers / Sound
diagnostics), 17 (Buy & Sell upgrade), 18 (group covers + more social
links) and 19 (public profile pages) were applied on 1–2 October 2026, and
steps 20 (remove location from posts — found already applied by hand) and
21 (security fixes) on 5 October 2026. Step 22 (group icons) has also run. Steps 23–29 (launch kit, money, campaigns, diagnosis & shops, store,
auctions, feed & badges) were run together on 20 October 2026. Left to do:
the optional phone notifications setup. Step 30 (business profiles) was applied
exactly as committed on 20 October 2026; types regenerated and photo count confirmed as 0.




---

## Prompt E5 — Advert to offer counts (step 61, after E4)

Cheapest: run it yourself in Lovable Cloud → Database → SQL editor (paste
`sql-to-run/61_advert_steps.sql`, press Run). Or ask Lovable:

```
Run sql-to-run/61_advert_steps.sql on the connected database exactly as
committed. Don't change any app code. Then confirm the functions
public.record_advert_step and public.admin_advert_steps exist.
```

---

## Prompt E1 — Why adverts come down (step 57, applied)

Cheapest: run it yourself in Lovable Cloud → Database → SQL editor (paste
`sql-to-run/applied/57_advert_end_reasons.sql`, press Run). Or ask Lovable:

```
Run sql-to-run/applied/57_advert_end_reasons.sql on the connected database exactly as
committed. Don't change any app code. Then confirm the function
public.admin_listing_end_reasons exists.
```

---

## Prompt E2 — Suggested Swaps (step 58, applied)

Cheapest: run it yourself in Lovable Cloud → Database → SQL editor (paste
`sql-to-run/applied/58_suggested_swaps.sql`, press Run). Or ask Lovable:

```
Run sql-to-run/applied/58_suggested_swaps.sql on the connected database exactly as
committed. Don't change any app code. Then confirm the function
public.suggest_swaps exists.
```

---

## Prompt E3 — Admin People details (step 59, applied)

Cheapest: run it yourself in Lovable Cloud → Database → SQL editor (paste
`sql-to-run/applied/59_admin_people.sql`, press Run). Or ask Lovable:

```
Run sql-to-run/applied/59_admin_people.sql on the connected database exactly as
committed. Don't change any app code. Then confirm the function
public.admin_people_overview exists.
```

---

## Prompt G1 — Google sign-up campaigns (applied)

Applied by the owner in the SQL editor on 19 December 2026. The SQL is at `sql-to-run/applied/56_google_signup_source.sql`. No further run is needed.

---

## Prompt I1 — Invite friends (applied)

Applied by the owner in the SQL editor on 19 December 2026. The SQL is at `sql-to-run/applied/55_invites.sql`. No further run is needed.

---

## Prompt T1 — RevMate Team inbox (applied)

Applied by the owner in the SQL editor on 19 December 2026. The SQL is at `sql-to-run/applied/54_team_inbox.sql`. No further run is needed.

---

## Prompt S3 — Same Brand feed adverts (applied)

Applied by the owner in the SQL editor on 18 December 2026. The SQL is at `sql-to-run/applied/52_same_brand_adverts.sql`. No further run is needed.

---

## Prompt S2 — safe usernames for new accounts (applied)

Applied by the owner in the SQL editor on 17 December 2026. The SQL is at `sql-to-run/applied/51_safe_new_user_usernames.sql`. No further run is needed.

---

## Prompt S1 — post and advert stats (applied)

Applied by the owner in the SQL editor on 17 December 2026. The SQL is at `sql-to-run/applied/50_content_stats.sql`. No further run is needed.

---

## Prompt C1 — twenty-four-hour post editing (applied)

Applied on 15 December 2026 as `0094_apply_post_edit_window_step_47.sql`, then hardened as `0095_harden_post_edit_window_step_47.sql`. Types regenerated. Recent edits work; expired edits and member attempts to reset the publish time are rejected. The final SQL is at `sql-to-run/applied/47_post_edit_window.sql`. No further run is needed.

---

## Prompt B3 — business notifications (applied)

Applied on 15 December 2026. The runner supplied its own transaction instead of the file's `BEGIN`/`COMMIT`; every other statement ran unchanged. Types regenerated, `SELECT public.business_notifications_ready();` returned `true` and `send-push` was redeployed. The SQL is at `sql-to-run/applied/46_business_notifications.sql`. No further run is needed.

---

## Prompt E1 — charger check-ins (applied)

Applied exactly on 15 December 2026. Types regenerated and `SELECT public.charger_reports_ready();` returned `true`. The unchanged SQL is at `sql-to-run/applied/45_charger_reports.sql`. No further run is needed.

---

## Prompt B2 — business service areas (applied)

Applied exactly on 15 December 2026. Types regenerated and `SELECT public.business_service_areas_ready();` returned `true`. The unchanged SQL is at `sql-to-run/applied/44_business_service_areas.sql`. No further run is needed.

---

## Prompt B1 — no first-day wait before adding a business (applied)

Already in place: on 15 December 2026 the live `private.guard_business_insert()` had no first-day check. The SQL is at `sql-to-run/applied/43_business_remove_first_day_wait.sql`. No further run is needed.

---

## Swap rating privacy — applied

Step 42 applied on 30 November 2026. Optional bodywork damage diagrams are stored with each advert; existing adverts and access rules are unchanged. Exact SQL: `sql-to-run/applied/42_listing_damage_marks.sql`. No further run is needed.

Step 40 applied on 30 November 2026. Swap invitations accept member-owned uploaded car photos through the existing guarded proposal flow. Exact SQL: `sql-to-run/applied/40_swap_invitation_photo.sql`. No further run is needed.

Step 41 applied on 30 November 2026. Existing advertised cars can be offered in a swap with their saved photo. Exact SQL: `sql-to-run/applied/41_swap_saved_listing_photo.sql`. All existing checks are preserved. No further run is needed.

Step 39 applied on 30 November 2026. Detailed swap ratings are private to the author and recipient; no ratings were changed. Exact SQL: `sql-to-run/applied/39_private_swap_ratings.sql`. No further run is needed.

---

## Business profiles — applied

Member self-service business management is also applied (0071); its ready-to-run copy is `sql-to-run/applied/31_member_business_management.sql`.

Step 30 is complete. The unchanged SQL is now at
`sql-to-run/applied/30_business_profiles.sql`.

---

## Prompt G3 — fixed-price quote slot (growth foundations)

```
Please run sql-to-run/38_fault_quote_deal_slot.sql on the connected Supabase
database, exactly as committed. It allows a new 'faults' placement in
affiliate_deals and inserts one starter deal (BookMyGarage) that is switched
off. Then regenerate the Supabase types and confirm with:

  select placement, partner, active from public.affiliate_deals where placement = 'faults';

(it should return one row with active = false).
```

---

## Prompt G2 — fault library schema (growth foundations)

```
Please run sql-to-run/37_fault_library_schema.sql on the connected Supabase
database, exactly as committed. It adds an 'editorial' value to the
fault_source enum and two nullable columns (cost_source_url, last_checked)
to car_faults. It changes no existing rows. Then regenerate the Supabase
types and confirm with:

  select column_name from information_schema.columns
  where table_name = 'car_faults' and column_name in ('cost_source_url', 'last_checked');

(it should return both names).
```

---

## Prompt G1 — fault search (growth foundations)

```
Please run sql-to-run/36_search_issue_posts.sql on the connected Supabase
database, exactly as committed. It adds one search function
(public.search_issue_posts, SECURITY INVOKER) and one index on the posts
table. It changes no data. Then confirm it works with:

  select count(*) from public.search_issue_posts(p_limit => 5);

(it should return a number without an error), and regenerate the Supabase
types.
```

---

## Prompt 1 — phone push notifications (optional)

```
Please set up web push notifications for RevMate:

1. Run sql-to-run/13_push_notifications.sql on the connected Supabase
   database, exactly as committed (it enables the pg_net extension and adds
   a push_subscriptions table and a trigger on notifications).
2. Generate a VAPID key pair for web push.
3. Add these edge function secrets:
   - VAPID_PUBLIC_KEY  = the generated public key
   - VAPID_PRIVATE_KEY = the generated private key
   - VAPID_SUBJECT     = mailto:<my email address>
4. Deploy (or redeploy) the edge function in supabase/functions/send-push
   (it must allow calls without a user JWT — supabase/config.toml already
   sets verify_jwt = false for it).
5. Run sql-to-run/applied/53_security_hardening.sql if it hasn't been run
   (it makes the database authorise each push with a single-use code, so
   no shared password is needed).

Then confirm the send-push function returns a publicKey on a GET request.
```

---


When something has run, move it to the "Applied" section of
`PENDING_SQL.md` and its file into `sql-to-run/applied/` (or ask
Claude/Lovable to do it).


## Step 63: Growth batch

Run `sql-to-run/63_growth_batch.sql` in the SQL editor exactly as written. It is additive and safe to re-run. It adds `daily_finds`, `private.message_nudges`, `listings.known_issues` and `listings.recent_work`, and the functions `daily_find`, `admin_set_daily_find`, `admin_waiting_first_posts`, `nudge_my_waiting_chats`, `set_listing_cv` and `model_owner_count`. Do not change any other code.

## Step 64: Phone push limits

Run `sql-to-run/64_push_limits.sql` in the SQL editor exactly as written. It adds `private.push_allowed` and replaces `private.dispatch_push_notification` with the same function plus one check. Do not change any other code.

## Step 65: Car condition badge

Run `sql-to-run/65_car_condition.sql` in the SQL editor exactly as written. It only adds the nullable `listings.car_condition` column. Do not change any other code.

## Step 66: Phone buzz limits opt-in

Run `sql-to-run/66_push_prefs.sql` in the SQL editor exactly as written. It adds `public.push_prefs` (members read and write their own row only) and replaces `private.push_allowed`. Do not change any other code.

---

## Prompt E10 — Breaking cars (step 67) — applied 2026-12-24

Already run once and verified. Do not run it again. The file is kept for the
record at `sql-to-run/applied/67_breaking.sql`; rollback is
`drizzle/migrations/0113_breaking_down.sql`.

## Prompt E11 — Protect Posts whitespace fix (step 68) — applied 2026-12-24

Already run once and verified. Do not run it again. The file is kept for the
record at `sql-to-run/applied/68_moderation_whitespace.sql`; rollback is
`drizzle/migrations/0114_moderation_whitespace_down.sql`.

## Prompt E13 — Remove deleted members' files (step 70) — NOT YET APPROVED

Wait for Vale's review and Jordan's approval. Run the read-only checks in
`PENDING_SQL.md` (step 70) first. Then: Lovable Cloud → Database → SQL
editor, paste `sql-to-run/70_media_cleanup.sql`, press Run. Rollback:
`drizzle/migrations/0116_media_cleanup_down.sql`. Don't press "Remove now"
in Admin until the first real deletion has been reviewed.

## Prompt E14 — Report profiles, comments and stories (step 71) — NOT YET APPROVED

Wait for Vale's review and Jordan's approval. Lovable Cloud → Database → SQL
editor, paste `sql-to-run/71_content_reports.sql`, press Run. Rollback:
`drizzle/migrations/0117_content_reports_down.sql`.

