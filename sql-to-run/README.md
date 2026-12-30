# SQL to run

Every database update that's in the code but **hasn't been run on the live
database yet**, numbered in the order to run them. Files that have already
been run live in `applied/` for reference.

| # | File | What it does | Status |
|---|------|--------------|--------|
| 13 | `13_push_notifications.sql` | Phone push notifications | Optional |
| 14 | `14_push_setup_after_keys.sql` | Connects the database to the push sender | Only with 13, after the keys are set up |
| 73 | `73_business_chat.sql` | Separate private customer/business conversations and unread counts | Applied 30 Dec 2026 as `drizzle/migrations/0098_apply_business_chat_step_73.sql`; moved to `applied/` |
| 72 | `72_business_multiservice.sql` | Match all declared services in business search and fault recommendations | Applied 30 Dec 2026 as `drizzle/migrations/0097_apply_business_multiservice_step_72.sql`; moved to `applied/` |
| 43 | `43_business_remove_first_day_wait.sql` | Lets new members with a confirmed email start a business draft straight away | Runs automatically when its draft is accepted |

Already applied (in `applied/`): 1–4 on 27 Sep 2026, 5–12 on 28 Sep 2026,
15–18 on 1 Oct 2026, 19 on 2 Oct 2026, 20–21 on 5 Oct 2026, 22 by 19 Oct 2026, 23–29 on 20 Oct 2026, 30–32 and 33–35 (business profiles, foundation, trust and safety, discovery) by 16 Nov 2026, and 36–38 (fault search, fault library schema, quote slot) on 22 Nov 2026, 48 (admin delete and notification status) and 49 (Browse Cars fill-in) 50 (post and advert stats) and 51 (safe usernames for Google sign-in) on 17 Dec 2026.

## Two ways to run them

**Easiest — ask Lovable.** Open `LOVABLE_PENDING_SQL_PROMPT.md` (in the main
folder), copy Prompt H (business profiles) and, if you want it, Prompt 1 (phone notifications), and paste each into Lovable.

**Or run them yourself** in the Supabase SQL editor (Lovable Cloud → Database
→ SQL editor): open each file here in order, copy the whole file, paste,
run, and wait for it to finish before starting the next one.

Files only *add* things — no posts, cars, profiles or messages are deleted
or changed. They were test-run against a copy of the full database schema
before being committed.

The app already works without them: each feature simply stays hidden until
its SQL has run, then appears on its own.

File 15 is a copy of `drizzle/migrations/0047_live_messages.sql` with a short header added.
File 16 is a copy of `drizzle/migrations/0048_diagnostics_audio_category.sql` with a short header added.
File 18 is a copy of `drizzle/migrations/0052_group_covers_and_socials.sql` with a short header added.
File 17 is a copy of `drizzle/migrations/0051_marketplace_upgrade.sql` with a short header added.
File 19 is a copy of `drizzle/migrations/0055_public_profiles.sql` with a short header added.
File 13 is a copy of `drizzle/migrations/0032_push_notifications.sql` with a short header added.
File 20 is a copy of `drizzle/migrations/0057_remove_post_location.sql`.
File 21 is a copy of `drizzle/migrations/0058_security_hardening.sql`.
File 22 is a copy of `drizzle/migrations/0060_group_icons.sql`.
File 23 is a copy of `drizzle/migrations/0063_launch_kit.sql` with a short header added.
File 24 is a copy of `drizzle/migrations/0064_money.sql` with a short header added.
File 25 is a copy of `drizzle/migrations/0065_campaigns.sql` with a short header added.
File 26 is a copy of `drizzle/migrations/0066_diagnosis_and_shops.sql` with a short header added.
File 27 is a copy of `drizzle/migrations/0067_store.sql` with a short header added.
File 28 is a copy of `drizzle/migrations/0068_auctions.sql` with a short header added.
File 29 is a copy of `drizzle/migrations/0069_feed_and_badges.sql` with a short header added.
File 57 is a copy of `drizzle/migrations/0103_advert_end_reasons.sql` with a short header added.
File 58 is a copy of `drizzle/migrations/0104_suggested_swaps.sql` with a short header added.
File 59 is a copy of `drizzle/migrations/0105_admin_people.sql` with a short header added.
File 60 is a copy of `drizzle/migrations/0106_admin_analytics.sql` with a short header added.
File 61 is a copy of `drizzle/migrations/0107_advert_steps.sql` with a short header added.
