<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Release history

- Text buttons and tabs use minimum heights and wrapping labels; scrolling filter strips reserve vertical and edge space for pill shadows, and photo strips reserve space for their glows.

- First-run onboarding uses a shared goal-to-route map and a two-screen introduction, saves completion through the existing profile flow, and waits for required consent; install prompts wait until onboarding is complete so welcome dialogs do not stack.
- Settings replays the shared onboarding dialog without saving completion or changing home preferences, so existing members can revisit the introduction safely.

- Notification invitations use the existing push subscription flow in a shared inline banner after onboarding; dismissal is per member/device, and browser permission is requested only by an explicit tap to avoid forced permissions or stacked dialogs.

- Essentials personalisation stores validated per-member/device preferences locally and keeps its editor accessible even when every section is hidden; no database changes are needed for layout choices.

- Member-owned businesses use existing member authentication and owner-scoped database policies; ownership and verification remain protected so business management cannot grant privileges.

- Legacy Deno functions with npm imports use a local `deno.json` with `nodeModulesDir: "auto"` so dependency resolution works during preview validation without adding browser dependencies.

- The sandbox dev server renders SSR HTML without Vite's index.html transform, so `src/routes/__root.tsx` keeps a dev-only React Refresh preamble shim; removing it stops the preview hydrating.

`src/lib/changelog.ts` is the app's release history. It powers the App
updates page (`/legal/updates`) and the machine-readable `/updates.json`.
Read it to see which version is current and what has shipped. When you ship
a user-facing change, add it to the newest release or start a new one at the
top, and list any SQL it needs under `requiredSql` (plus in `PENDING_SQL.md`).

## SQL that hasn't been run yet

`PENDING_SQL.md` lists migrations that are committed but not yet applied to
the live database, and `sql-to-run/` holds ready-to-run numbered copies with
Lovable prompts in `LOVABLE_PENDING_SQL_PROMPT.md`. When you add a new
migration, add it to all three. Once a file has been run, move it into
`sql-to-run/applied/` and its entry to "Applied" in `PENDING_SQL.md`.
Lovable records what it runs as its own copies in `drizzle/migrations/`
(e.g. 0038–0040 duplicate 0035–0037), so a new migration takes the next
free number after those.

## Location is sensitive

Read `docs/LOCATION_PRIVACY.md` before building anything that uses location
(member areas, distances, maps, "nearby" features). Location is opt-in and
coarse (postcode district or ~1 km). Other members only ever see rounded
distances, never someone's area or coordinates. Under-18s are excluded from
sharing, and blocks always apply. Planned features (Find a friend, Heartbeat)
have their safety design written down there.

## Marketing notes

`TIKTOK_PIXEL_NOTES.md` holds the TikTok Pixel setup (how it's built, how
to get the Pixel ID, ad settings). When the user asks about the TikTok
Pixel or TikTok ads, start from that file. Wider TikTok and app store notes
are in `APP_STORE_GUIDE.md`; payments and deals are in `MONETISATION_SETUP.md`.

- Lendawatt page and search dialog share a local brand header; keep their surface styling scoped to `.charge-theme` so the main app theme is unaffected.
- Public browsing paths live in `src/lib/publicPaths.ts` for isolated access tests; Lendawatt exposes only its explanation signed out and keeps private tools behind its existing session branch.
- Shared-post visitor access and indexing use `isPublicReadablePost` on ordinary RLS-returned rows: public faults and active public non-group adverts only, so sale/swap links work without opening private discussions or actions.
- Resolve missing garage fuel categories through the shared EV model resolver; explicit member fuel choices win so mixed-engine cars aren't misclassified.
- Lendawatt compatibility and requests use the same selected current garage car or temporary friend-car details; scope cached results by member, vehicle and connector to prevent stale pairing.
- Compatibility cache keys include the selected vehicle's current details, while saved-car checks reload the owner's garage row on the server; only the selected host is checked to avoid unnecessary AI calls.

- App-wide search uses ordinary member/visitor access and settles each result type independently so a denied or missing source cannot break other results.
- The public car-swap feed reads active car listings marked open_to_swaps through the ordinary client; tags stay in descriptions and proposals/agreements keep their existing private deal flow, avoiding duplicate adverts or permissions.
- Swap advert creation uses the five-step wizard on `/sell?swap=true`; null prices mean open swap ideas and non-null prices are guide values across swap summaries, so no-price cars are never advertised as free.
- New swap invitations reuse `propose_swap` through `propose_swap_with_photo`, validating any uploaded photo against the caller’s storage path while keeping the existing ownership, age, block and rate-limit checks.
- Sale-to-swap conversion updates the existing listing rather than creating another; shared damage diagrams store validated percentage coordinates and notes on the listing so posting, editing and viewing use the same data and access rules.
- Post text edits use the database-enforced 24-hour `private.guard_post_edit()` rule, not just the card UI; member-facing content and publish time are protected after the window while moderation, counters and fault resolution keep their existing paths.
- Home's guest welcome and the guest banner follow the pure rules in `src/lib/guestWelcome.ts`; the welcome is server-rendered for new visitors and a pre-paint script hides it for known members and returning guests, so access rules in `AuthGate`/`publicPaths` stay untouched.
- `/sell-free` is the shareable seller sign-up link; a pasted advert stays in this device's localStorage (`src/lib/pendingAdvert.ts`) until the member fills the sell form themselves, so nothing is posted or stored server-side on their behalf.
- Car advert intent (For sale / Sale or swap / Swap only / Just looking) is derived in `src/lib/dealIntent.ts` from `open_to_swaps`, `open_to_offers` and `price`, with no new column; forms write those fields through `intentFields` so they read back the same.
- Admin → Promote (`src/lib/promoKit.ts`) shares short `?via=fb|wa|ig|tt|qr|x` links; `captureAttribution` maps them to a source and uses the page as the campaign, so Marketing counts them without long UTM strings.
- Owner stats for posts/adverts come from `my_content_stats` (owner-only SECURITY DEFINER, counts only); shares are recorded once per member per day and `?via=` visits per item per day, so no viewer identities are ever exposed to the owner.
- "Continue with Google" uses `@lovable.dev/cloud-auth-js` via `src/integrations/lovable`; new OAuth users get a random `@driverNNNNN` from `handle_new_user` (0098, never their email) and must pass `ConsentGate` (age + terms) like everyone else.
- Home Same Brand/My Car browsing uses `feedFilterCarId` in `src/lib/feedCarFilter.ts`: no pick means all current garage makes, chips narrow it, and the composer's posted-as car never changes the filter; `community_feed` (0099) also matches adverts by their own make/model.
- Sell/swap paste boxes treat a bare link as no text (`isLinkOnly`); RevMate never fetches Facebook content.
- Buy & Sell and /swaps put the newest live adverts in their server HTML (<noscript> links + ItemList JSON-LD) via `fetchListingLinksSeo` (signed-out read, server only); listing pages and the sitemap already carry their own SEO.
- AI/search visibility: robots.txt names search and AI answer bots (OAI-SearchBot, ChatGPT-User, Bingbot, PerplexityBot, Claude-SearchBot, Applebot) with the same private-path disallows; `public/llms.txt` is the AI guide; advert pages render `CrawlableListing` (<noscript>) from the loader's public fields.
- RevMate Team inbox (0100): `team_messages` is reached only through `team_*` RPCs; members (16+) see "RevMate Team" at `/messages/revmate-team` (static path; usernames cannot contain "-") and never the admin's identity; Admin → Team inbox sends direct or group messages (5 groups/day, internal links only, muted members skipped) and reads replies.
- Phone pushes are authorised by a single-use code the notifications trigger stores in `private.push_dispatches` and `send-push` redeems with `claim_push_dispatch` (service role only); no shared password, so an outside caller can never trigger a push.
- Third-party API keys stay in server secrets behind a server function (e.g. `OCM_KEY` in `src/lib/ocm.server.ts`), never in `VITE_` variables, which ship to every browser.
- Invite friends (0101): links are `/i/<username>` (public, noindex); the page stores the inviter on this device and `ClaimInvite` (in `__root`) calls `claim_invite` once after sign-in, which only credits brand-new accounts (14 days), never self; inviters get Recruiter (3) / Ambassador (10) badges; only counts are shown.
- Campaign attribution (`src/lib/attribution.ts`) is memory-only by default; it survives a Google sign-in hop via sessionStorage, and is remembered 7 days on the device only with ad-cookie consent (cleared on "no"). Google sign-ups save it with `save_my_signup_source` (0102, new accounts only, first source kept).
- `/go/*` landing pages redirect to `/` only when the installed Home Screen app launches on them (`skipLandingInInstalledApp`, first page only, no visit counted); in-app taps and normal browsers still show them. `countVisit` keys a missing source as "direct" so one visit counts once.
- Campaigns can carry `search` and `signUpFirst` (`src/lib/campaigns.ts`): `/go/showcase` → `/?view=community&compose=true` (home auto-opens the composer once for signed-in members) and `/go/groups` → `/groups?create=true` (opens the new-group form); signed-out visitors go to `/signup?redirect=…` first.
- Fix a problem's business suggestions (`src/lib/faultBusinesses.ts`) reuse `search_businesses_v2`: fault system → business categories (EVs → `ev_specialist`, stop-driving adds `recovery`), kept only if based in/covering/near the member's own saved area or serving the whole UK, make specialists only for their make, never 'caution'; nothing renders when none fit, and promoted ones are labelled. Warning-light answers use `dash` symbols drawn in `src/components/DashIcon.tsx`.
- Warning-light diagnosis lives in the `warning_light` area of `src/lib/diagnosis.ts`: each light picks its own cause, then "flashing / start-up only", "other lights with it" and "how it drives" refine it (red brake + ABS together, flashing-then-steady tyre = sensor, lots at once = charging/12V). Symbols are original SVGs in `DashIcon.tsx` (never copied from stock packs); 6+ light options render as a grid.
- Advert end reasons (0103): ending an advert is one tap from `END_CHOICES` in `src/lib/endReasons.ts`; the listing status keeps its old values (keeping/break/no_interest/time_wasters → `withdrawn`, swapped → `other` + car to Previously owned) and the finer reason goes to the private `listing_end_reasons` via `record_listing_end` (owner, ended adverts only; failure never blocks ending). Admins read counts/notes with `admin_listing_end_reasons`; "Taking a break" gets one relist nudge from `send_my_relist_reminders`, called on app open like MOT reminders.
- Ad links (Admin → Promote → Ad link, `AD_DESTINATIONS`/`adLink` in `src/lib/promoKit.ts`): destination × TikTok/Instagram, using the `?via=` convention appended after existing filters. `linkCampaign` (`src/lib/campaignLabel.ts`) names them `browse-swaps`, `browse-sale` (`/marketplace?type=car&sale=true`, parsed by `src/lib/marketSearch.ts`; `isSaleCapable` = For sale or Sale or swap) and `advert`; `/go/tiktok`, `/sell-free`, `/swap-free` are unchanged. Each campaign:source counts once per tab (`revmate:counted` in sessionStorage); `safeRedirect` strips tracking params so returning after sign-up isn't recounted; copied-to-Safari links carry `cont=1` (attribute, don't count).
- Suggested Swaps (0104): `readSwapWants` (`src/lib/swapWants.ts`) reads "What would you swap for?" into editable wants/deal-breakers/cash with source wording (passing mentions and vague text never become wants); only owner-confirmed prefs in private `listing_swap_prefs` count, and only while the advert wording is unchanged. `suggest_swaps` (SQL) requires a fit both ways, vetoes deal-breakers and unverifiable hard limits, blocks, test adverts, open deals and explicit cash conflicts, ranks deterministically and returns ≤3 (one per owner) with public fields only. Owner-only on their live swap advert, admin-only until `SUGGESTED_SWAPS_ENABLED`; no alerts. The UI is one row of chips read from the wording (`prefChips`), tap × to remove, and one type-to-add box parsed by the same reader (`addTyped`). Optional AI reading (`swapWantsAi.*`) is tap-only on the existing Lovable gateway, strips contact details and keeps only items whose source wording is in the text. Counts are daily totals via `note_swap_suggestion`.
- Admin → People (`src/components/AdminPeople.tsx`, 0105 `admin_people_overview`, admins only): cards with last active (latest of `last_active_on`, last sign-in, last message), where they came from (`signup_sources` or inviter), garage/for-sale counts and message counts; tap for a detail sheet with garage, live adverts and account actions. Message text is never read; without the SQL the list still works with basics.
- Admin → Analytics (0106, `src/components/AdminAnalytics.tsx`, `src/lib/adminAnalytics.ts`): in-house, no outside analytics service. `trackPage` (`src/lib/siteAnalytics.ts`, called from `__root`) sends `record_page_view` with a random per-tab id held only in memory, a fixed page area (`pageArea`), the attribution source and signed-in flag; never on admin pages or staff devices. `admin_analytics(p_days)` returns one JSON of counts (live in last 5 min, KPIs vs previous period, daily, hours, sources with join/bounce/activation, new member journey, top posts/adverts); "What's working" is rule-based (`insights`) and "Copy numbers for AI" copies plain text, so nothing depends on Lovable's AI.
- Advert to offer (0107, `src/lib/advertSteps.ts`): anonymous daily counts of view → tap → asked_to_join → back_after_join → sent per source/action, deduped per advert per tab in memory, never for owners or staff devices. Guests who tap Swap/Offer/Message join via `advertResumePath` (`/marketplace/<id>?then=<action>`); back on the advert, signed in and past consent, the page reopens that form and strips `?then=`. `OnboardingDialog` skips advert pages (`ADVERT_PATH`) so the welcome can't navigate away. Analytics hides rate/best-time insights while visit counts are newer than the period (`visitsArePartial`).
- Fix a problem (`src/lib/diagnosis.ts`): `diagnose()` runs safety first (area `safety`, option `danger`, `urgency` floor via `worse()`), then rule-outs (`excludes`, `only`, confirmed `Gearbox` via `areaFor`), then scoring; `needClue` replaces a guess when answers say nothing (key question "Not sure"). Questions can branch with `askIf`. No percentages are shown. AI may add a warning but never lowers `result.urgency`. "Describe it" (`src/lib/describeIt.ts`) and fault codes (`src/lib/faultCodes.ts`, generic SAE meanings only; maker codes are labelled, never guessed) run on the device with no AI. Garage "automatic" alone doesn't set a gearbox type. Model-specific known faults need a recorded source per variant before they're added.
- Analytics accuracy/timing (0108): the visit id lives in sessionStorage per tab (`revmate:tab`), so a refresh is the same visit; bots (`isBot`), the Lovable editor/`?utm_source=lovable` (`isTestVisit`, `TEST_SOURCES`) and staff devices are never counted, and the SQL deletes/ignores lovable rows. `record_page_view` adds on-screen time (gaps ≤75s only) to `page_time_counts`; `markJoined()` → `mark_tab_joined` (signup form + new Google accounts in `ClaimInvite`, once per tab, signed-in only for accounts <1h old). `admin_analytics_timing` feeds "How long people take to join" and "Time spent in the app"; Admin → Analytics opens on the Simple view.
- Share preview cards: `public/og-*.png` are made by `scripts/og-cards.mjs` (run with Playwright's Chromium); `seo()` marks local `/og-*.png` cards as 1200×630. `/go/*` uses `campaignImage(slug)` (`src/lib/campaigns.ts`), Promote quick links carry `image`, and `/marketplace` picks swaps/sale cards from `?swaps`/`?sale`. `/go/swap` and `/go/sell` redirect to `/swap-free` / `/sell-free` without counting, so the visit counts once there. `tests/share-previews.test.ts` checks every card exists.
- Challenge links (`/c/<tag>`, `src/lib/challengeLinks.ts`): public, noindex; preview card `og-ch-<tag>.png` for each `CHALLENGE_IDEAS` entry (else `og-challenge.png`, made by `scripts/og-cards.mjs`); "Post your car" → `/?view=community&compose=true&tag=<tag>` (guests via `/signup?redirect=`), and home's composer starts with `#tag `. Visits count as `ch-<tag>` (page area `challenge`); `/go/swap` and `/go/sell` don't count in `captureAttribution` because `/swap-free` / `/sell-free` do.
- Invite links (`isInvitePath` in `src/lib/invitePages.ts`: `/c/*`, `/go/*`, `/i/*`, `/swap-free`, `/sell-free`) hide TopNav, BottomNav and the guest banner for guests, like a Facebook/WhatsApp invite. `/c` and known `/go` pages use `InviteShell`: icon tile (or 4 entry photos), title, one line, one button, "Log in" at the foot. Don't put the share card image on the page itself; it repeats the words.
- Rev meter (`src/components/RevMeter.tsx`, bands in `src/lib/revLevel.ts`): SVG gauge in the logo's style. Advert strength (`listingQuality`/`advertStrength`) shows through `StrengthGauge` with at most the two biggest missing items; the post box swaps its hint line for a small meter + one tip (`postStrength`) once there's text or media. Price scale on adverts reuses `priceGuide` (4+ comparable RevMate cars, never invented); no outside valuation service.
- Switched posts (`src/lib/carSwitch.ts`): no new column; the body starts "🔁 Switched: <old> → <new>" and `PostCard` shows `SwitchBanner` (old logo greyed → new logo) above the rest. Only offered after marking a car Sold or "Swapped / other" (or the old car's switch button), and only posted when the member taps Share.
- Growth batch (0109, `src/lib/growth.ts`): Find of the day (`daily_finds`, admin picks on the advert page, `DailyFindCard` in FeedHighlights), Admin → People "Say hi to new people" (`admin_waiting_first_posts`), `nudge_my_waiting_chats` (called on app open with the other reminders; one nudge per chat ever, 12h+ unread, 8am–10pm UK, max 3, blocks respected), Car CV (`known_issues`/`recent_work` via owner-only `set_listing_cv`) and `model_owner_count` (number only; club link at `CLUB_OPENS_AT` = 10). All calls fail quietly before the SQL runs.
- Phone push limits (0110): `private.push_allowed(user, kind)` runs inside `private.dispatch_push_notification` before the single-use code is made. Quiet hours 10pm–8am UK let only urgent person-to-person kinds through; nudge kinds max 2 buzzes/24h and none while the last 3 nudge buzzes are unread; likes max 3/hour. The bell (notifications row) is never affected. Adding a new notification kind: decide whether it's urgent, a nudge, or neither.
- Car condition (0111, `src/lib/carCondition.ts`): `listings.car_condition` NULL / `spares_repairs` / `non_runner`, picked with `CarConditionPicker` in sell, edit and the swap wizard; `listingCondition()` uses the saved value, else reads the advert wording (`conditionFromText`). `createListing`/`updateListing` retry without the column if it's missing. `CarConditionBadge` sits bottom-left on advert cards (outside the one-badge rule) and large on the advert page. Damage tagging (`CarDamageMap.tsx`) colours pins per kind (`KIND_TONE`), drops them with `.pin-drop`/`.pin-ring` and uses kind chips; the stored marks format is unchanged.
- Push limits are opt-in (0112): `public.push_prefs` (own row; no row = all off) holds `quiet_hours`, `limit_nudges`, `limit_likes`, set from Settings → Notifications (`PushLimits.tsx`, hidden before the SQL); `private.push_allowed` returns true unless the member switched a limit on. Damage drawings are `public/damage/<view>.svg` (traced from line art the owner supplied as free to use; top view rotated front-up), shown as `<img>` with `dark:invert`.
- Profile completion (`src/lib/profileProgress.ts`, `ProfileProgress.tsx`): own profile only, ring + one next step (joined counts as done), "×" snoozes 7 days in localStorage. Car CV on garage cards (`GarageCarCv.tsx`) shows only real data (MOT/tax dates, miles, mods, photos, since). Make/model SEO pages `/cars-for-sale/<make>[/<model>]` (`src/lib/makeModelPages.ts`, public, real live adverts via signed-out read, test adverts excluded, `noindex` when empty, unknown make → 404) are in the sitemap via `fetchForSalePaths`; car adverts link to them with `MoreLikeThisLink`.
