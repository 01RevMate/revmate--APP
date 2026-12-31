# Roadmap

## Done

- [x] Let existing members replay both welcome screens through Settings without resetting their account.
- [x] Simplify signup welcome into a goal choice and short icon-led walkthrough; all five guides checked at 430px with a temporary member, swap choice opens /swaps, completion persists, and install windows wait until welcome finishes. Nine destination/notification tests passed.
- [x] Add an optional signed-in notification invitation after welcome setup, with per-member/device dismissal and iPhone home-screen setup.
- Car Battles hidden app-wide (nav, feed strip, tabs, copy); /battles redirects signed-in users to Rankings. One shared flag: BATTLES_ENABLED in src/lib/features.ts
- Message seller button on adverts with prefilled questions (verified end-to-end)
- Seller achievements: Amateur Salesman (1+ listing), Real Salesman (3+)
- Report-a-seller flow on adverts (scam etc., duplicate reports blocked)
- Seller score on profiles, shown only once a user has listed something
- Created @MiaAMG with her Mercedes A45, three posts, replies, car likes, and follows

## Open

- [x] Friendly welcome for people without an account on Home (Join free, Log in, Have a look), a guest banner on shared public pages, and no change for members. Checked at 440px as a visitor (welcome, look around, reload, shared post and advert, hiding the banner) and with a temporary member; nine rule tests pass.
- [x] Let post photos up to the existing 50 MB storage limit through the app's photo picker; other photo limits unchanged. A real 7.1 MB mobile upload passed, and temporary content was removed.
- [x] Let members edit their own post text for 24 hours, then allow deletion only; live rules reject expired edits and publish-time resets. Mobile edit/delete checks and 97 rule tests passed.
- [x] Fix the reported wonky iPhone start-time field on Post a meet and check the neighbouring date/time fields; 393px browser check shows the full value inside a 44px field with no horizontal overflow.
- [x] Declutter the Meets location tabs on iPhone with shorter labels and one spaced row; Upcoming, My meets and Nearest all fit at 393px.
- [x] Make coarse location easy to set across Settings, Meets, Buy & Sell, selling and Lendawatt, with explicit permission guidance and postcode fallback; real browser tap saved only LA4 and two privacy-flow tests pass. Fuel/EV and business searches retain their existing direct location flow with clearer guidance.
- [x] Fix clipped filter-button glows and blocky photo glows in Essentials; desktop and 320/390px phone layouts checked.
- [x] Keep feed and business filters as spaced sideways-scrolling rows, not stacked pills; selection and scrolling checked.
- [x] Make Essentials shortcut icons round; both icon sizes remain fixed.
- [x] Make Lendawatt more prominent on Essentials with EV-community wording and find/offer charging actions; phone layout and charger destination checked.
- [x] Simplify Lendawatt car selection and comparison, refresh saved-car matching cache after edits; live friend-EV search, AI matching and unsent message review verified with a temporary member; range, age, block, approval and expiry tests passed.
- [ ] Verify new Lendawatt request/approval/directions end-to-end with two consenting members; no test message sent to the real host. Saved-car live matching not exercised this turn (unit-tested).
- [x] Add cleaner spacing between marketplace search, sale/swap tabs and price filters; phone/desktop checked with 16px between rows and working Swaps tab.
- [x] Make shared sale/swap posts readable before sign-in, preserve private actions and verify real visitor links plus signed-in adverts. Real sale/swap posts and adverts open signed out; message/proposal prompts and private Messages gate verified; temporary member opens invitation form. Initial post HTML is indexable; /swaps is in sitemap.
- [x] Convert existing car adverts to swaps without replacing their information; add optional editable damage diagrams to sale/swap posting and adverts. Temporary-member posting, sale-to-swap conversion, preservation and saved damage read-back verified on phone/desktop.
- [x] Simplify swap adverts into five steps with photo placeholders, optional value guidance, tags and review; invitations include car details/photo with approve/decline/discuss. Verified posting and read-back for open/guide-value adverts, invitations, Messages, approval and decline with two temporary test members.
- [x] Give car swaps a dedicated public feed, swap tags, posting entry and navigation using existing adverts and private deals; phone/desktop browsing and sign-in gates verified, 19 tests pass.
- [x] Verify posting a swap and viewing its tags in the new feed with a member account; five-step posting, uploaded photo and tags read back using a temporary test member.
- [x] Add Buy & Sell swaps with swap wishes, parts comparison and a filter; signed-out filter checked, posting a swap needs a signed-in check.
- [ ] Add a visible top search for adverts, businesses, cars, people, groups, hashtags and charging tools; signed-out phone flow verified. Signed-in result check awaits a member session after the temporary test account was declined.
- [x] Permanently removed the six confirmed demo accounts, their 27 posts, demo businesses/activity and 23 uploaded files; all four real members and their seven posts preserved.
- [x] Connect Lendawatt saved/friend vehicle selection and EV recognition, selected-car AI matching, messages, role-specific host alerts and requests; Morecambe search/send/read-back/cancel verified on a real session. Approval and expiry pass isolated database tests.
- [ ] Verify host approval and driver directions using both real accounts; awaiting permission to sign in as the host. Public-map tiles render, but completed public-charger lookup remains unverified.
- [x] Make Lendawatt explanation public, retain private member actions, and correct EV map search metadata; desktop/mobile and privacy tests passed.
- [x] Publishing requested for public charger-page changes with user approval; deployment completion not yet verified.
- [x] Check Google’s globe icon: published icon declarations and ICO/48px/192px images return 200; Google controls when its results update.
- [x] Remove Shop from the mobile bottom bar; desktop link stays unpublished until the shop is live
- [x] Create an official RevMate Christmas coming-soon shop post through the authenticated admin posting UI; confirmed in feed
- [x] Essentials home personalisation: choose visible quick buttons and section order; saves per device and verified after reload
- [x] Member-owned business creation and management with contact details and logo
- [x] Clearly labelled demo business with images and authenticated demo activity using the new tools
- None (revmate.app dropped by user — not owned; revmate.co.uk + www already live, primary confirmed)
- [ ] Broader SEO push: discoverability for EV chargers, fuel prices, posts, marketplace, Google Images, backlinks
- [x] Google Search Console setup (verify + submit sitemap)
- [x] Home EV charger guide (/ev-chargers/home) with member ratings
- [x] Essentials: choose "find a car" or "use a car I own" (like the feed) when signed in
- [ ] Later: promote home charger installers with ads (waiting on user go-ahead)
- [ ] Community chargers: Essentials tile, step-by-step host setup, optional prefilled post with ChargeMate logo image, "Community Charger" badge
- [ ] Community chargers: dedicated standout card on EV chargers page and Essentials (not a plain list row)
- [ ] Community chargers: promote first to members with an EV in their garage; quieter for everyone else
- [ ] Essentials 'Latest for sale': rank adverts by member's garage cars (makes/models) and saved searches/recent views
- [x] Community chargers: menu entry for all, buttons depend on joined state
- [x] Community chargers: written reviews of hosts to build trust
- Community chargers: split Find a charge / My charger into two groups, keep Stranded help
- Miles: single big typeable number
- Group buttons centred, solid green, glowing border
- Step bar percentage
- Suggest catchy, untaken SEO name for Community chargers (needs user pick)
- Rename to Lendawatt (Lendawatt Community by RevMate)
- Phone: no slider, Next/Back everywhere
- Pulsing green screen edge
- Lendawatt intro animation
- No hosts -> nearby public chargers -> sorry screen with help numbers
- Nicer 'Is this an emergency?' toggle
- Find-a-charge steps in a closable pop-up
- Charge requests also appear in Messages
- Find a charge launcher in pulsing green box

- [x] Polish Lendawatt window, centre original logos and heading, and move stranded help to a red bottom panel.
- [x] Lendawatt Find a charge: minimal Curva-style profile boxes (their charger / your car)
- [x] Green Magic Card (Uiverse) borders on Lendawatt boxes and window
- [x] Replace old Community Charger logo with new Lendawatt logo everywhere incl. posts

- [x] Buy/Sell/Swap upgrade: photos, messages, swap proposals, acceptance, agreements
- [x] Rate the other member after a swap
- [x] Replaced the date-of-birth question with one "I confirm I'm 18 or over" tick when joining and in the terms pop-up; Confirm your age pop-up removed; members who agreed stay visible on shared links. Joining steps checked at 440px up to the final button; a full sign-up and a Google sign-in were not completed.
