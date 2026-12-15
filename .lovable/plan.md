# Friendly welcome for people without an account

## What happens today (confirmed in the code)

- Anyone who is not signed in and opens RevMate's home page is dropped straight into Essentials, the tools screen, with no introduction. This is deliberate: the home screen picks Essentials for visitors and the community feed for members.
- A friendlier "Join RevMate to see…" screen already exists, but it only appears on members-only pages (Revs, Battles, messages and so on). The home page and most shared links skip it.
- Shared links to public posts, adverts, cars, meets and businesses open that page directly, with nothing explaining what RevMate is or how to join.

## What visitors will see instead

### 1. A welcome screen on the home page

A visitor without an account who opens revmate.co.uk sees a proper welcome instead of Essentials:

- RevMate logo and a short, warm headline saying what RevMate is (the UK car community).
- Three or four short reasons to join, with icons: real owners and their cars, meets near you, free adverts and swaps, handy tools such as fuel prices and chargers.
- A small live preview of real public content (a few recent public posts or adverts), so it feels busy rather than empty.
- Three clear buttons: **Join free**, **Log in**, and **Have a look**.

"Have a look" lets them browse as a guest, exactly as they can today (public posts, cars, adverts, Essentials tools). Their choice is remembered on that device, so the welcome does not keep reappearing on every visit.

### 2. A friendly banner on shared links

When a visitor arrives by a shared link (a post, advert, car, meet or business), they still land on the thing that was shared, since that is what they tapped for. A slim, dismissible banner sits with it: "You're viewing RevMate as a guest. Join free to like, comment and message." with Join and Log in buttons. After joining or logging in they return to the same page.

### 3. Guest browsing stays tidy

- While browsing as a guest, a small "Join free" reminder stays reachable, so guests always have a way in without being nagged by pop-ups.
- Signed-in members see no change at all.
- Members-only pages keep the existing join screen.

## What stays the same

- What guests are allowed to see does not change. No private posts, groups, messages or member locations are opened up.
- Sign-up, log-in, the age and consent steps and the first-run tour for new members are untouched.
- Search engines still see the same public pages.

## Checks before finishing

- Open the home page signed out on a phone-sized screen: welcome appears; each of the three buttons goes to the right place.
- Tap "Have a look", leave and come back: the welcome does not reappear, and guest browsing works as before.
- Open a shared public post and a shared advert signed out: the content shows with the guest banner; joining returns to that page.
- Sign in as a member: home opens as normal with no welcome or banner.
- Add a small automated test for the rule that decides who sees the welcome (visitor who has not chosen: yes; visitor who chose "Have a look": no; member: never).
- Add a line to the App updates page.

## Technical details

- `src/hooks/useHomeMode.ts` currently defaults signed-out visitors to `"essentials"`; `src/routes/index.tsx` renders `EssentialsHome` for that mode. Add a pure helper (for example `shouldShowGuestWelcome({ user, authLoading, dismissed, hasViewParam })` in `src/lib/guestWelcome.ts`) and render a new `GuestWelcome` component from the home route when it returns true. Explicit `?view=` links bypass it.
- Dismissal is a per-device localStorage flag read with `useSyncExternalStore` and a `null` server snapshot, matching `useHomeMode`, to avoid hydration mismatches. The server render for signed-out visitors shows the welcome, which keeps the `h1` and existing head/structured data for SEO.
- Live preview reuses the existing public feed query through the ordinary signed-out client; no new policies, tables or migrations.
- Guest banner: a shared `GuestBanner` component mounted in the app shell for signed-out visitors on public paths other than `/`, `/login`, `/signup` and password pages; dismissal per session; links carry `redirect` via the existing `safeRedirect`.
- Reuse the perks list and styling from `JoinWall` in `src/components/AuthGate.tsx` so the two screens match; `AuthGate` and `src/lib/publicPaths.ts` access rules are not changed.
- Test: `tests/guest-welcome.test.ts` beside the existing tests.
- Changelog entry in `src/lib/changelog.ts`; no SQL required.

## Optional ideas

- Tailor the welcome headline to the shared link type (for example "See this car on RevMate").
- Show member and car counts on the welcome once the numbers are worth showing.
