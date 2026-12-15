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

## Prompt B3 — business notifications (pending)

> Run `sql-to-run/46_business_notifications.sql` exactly as written on the live database, then regenerate the
> Supabase types. It adds three notification kinds (`business_update`, `business_review`, `business_admin`) to
> `notifications_kind_check` and adds AFTER triggers on `businesses`, `business_revisions`,
> `business_tier_requests`, `business_appeals`, `business_reviews`, `business_reports`, `review_reports`,
> `business_photo_reports` and `business_flags` that insert notifications for the business owner or for active
> admins. No tables, policies, grants or existing functions change. Afterwards confirm
> `SELECT public.business_notifications_ready();` returns `true`. Then move the file to `sql-to-run/applied/` and
> its entry to "Applied" in `PENDING_SQL.md`. Also redeploy the `send-push` edge function so phone notifications
> use the new wording.

---

## Prompt E1 — charger check-ins (applied)

Applied exactly on 15 December 2026. Types regenerated and `SELECT public.charger_reports_ready();` returned `true`. The unchanged SQL is at `sql-to-run/applied/45_charger_reports.sql`. No further run is needed.

---

## Prompt B2 — business service areas (applied)

Applied exactly on 15 December 2026. Types regenerated and `SELECT public.business_service_areas_ready();` returned `true`. The unchanged SQL is at `sql-to-run/applied/44_business_service_areas.sql`. No further run is needed.

---

## Prompt B1 — no first-day wait before adding a business (pending)

Only needed if the draft that carries it was not accepted (accepting the draft runs it automatically).

> Run `sql-to-run/43_business_remove_first_day_wait.sql` exactly as written on the live database. It replaces
> `private.guard_business_insert()` without the first-day account-age check and changes nothing else. Afterwards
> confirm the function body no longer contains "after their first day" and still contains "Confirm your email
> address before adding a business" and "You can have up to 3 businesses". Then move the file to
> `sql-to-run/applied/` and its entry to "Applied" in `PENDING_SQL.md`.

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
   - PUSH_WEBHOOK_SECRET = a new long random string
4. Deploy (or redeploy) the edge function in supabase/functions/send-push
   (it must allow calls without a user JWT — supabase/config.toml already
   sets verify_jwt = false for it).
5. Run sql-to-run/14_push_setup_after_keys.sql, replacing
   <PUSH_WEBHOOK_SECRET> with the same value used in step 3.

Then confirm the send-push function returns a publicKey on a GET request.
```

---

When something has run, move it to the "Applied" section of
`PENDING_SQL.md` and its file into `sql-to-run/applied/` (or ask
Claude/Lovable to do it).
