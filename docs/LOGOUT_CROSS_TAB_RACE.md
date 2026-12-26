# Sign-out: the remaining cross-tab race (HELD, not production-ready)

Status: branch `claude/logout-isolation` @ `b9ba7ce` is HELD by review
(26 Dec). This note records what is still unsafe and the options for
fixing it. No code change goes with it. Unit tests and browser mocks are
not a replacement for real platform QA (Safari/WebKit, installed app,
iOS/Android native shell).

## What the branch guarantees

- Within one tab: the check and the removal of the saved login happen in
  one synchronous step (`forgetLoginIfSame`), with no await in between.
- The app's own sign-ins (login, signup, re-auth, Google) and sign-out's
  removal share the Web Lock `revmate:auth-storage`.
- Sign-out never reports "signed out", or announces it, if the final read
  finds a newer login.

## The remaining race

supabase-js (auth-js 2.116.0) writes the saved login itself, without our
lock:

1. **Automatic token refresh**, run by the SDK on a timer in every open tab.
2. **`setSession` / sign-ins started inside the SDK** (e.g. finishing an
   OAuth or magic-link return through `detectSessionInUrl`, or a
   `storage` event the SDK reacts to).
3. **Cross-tab visibility delay.** `localStorage` in one tab sees another
   tab's write only after that write is committed and propagated, so
   "compare then remove" in tab 1 cannot be atomic against tab 2's write.

How it goes wrong:

- Tab 1 (A) passes the comparison and removes the key.
- Tab 2 has just written B through one of the paths above, outside the
  lock, and the write hasn't reached tab 1 yet.
- Tab 1's removal deletes B's login. B is signed out unexpectedly.

The settle delay and the final re-read make this unlikely and keep the
result honest (it never says "signed out" if it sees B). They don't
prevent it.

Case 1 is mostly the same session (refresh keeps `session_id`), so the
comparison treats it as A's. The real risk is cases 2 and 3 with a
different member, or the same member signing in afresh.

## What fails closed today (legitimate sign-outs blocked)

- No Web Locks (older Safari before 15.4, some in-app browsers) → "blocked".
- Async storage adapter (the Lovable editor preview's postMessage broker)
  → "blocked".
- Native shell: depends on the WebView's Web Locks support. Not verified;
  Keychain handling stays separate.

These blocks need a decision before release. A sign-out that can't
complete is a support and safety problem too, e.g. on a shared phone.

## Design options (for a decision, not started)

1. **One authoritative lock for every write, via the SDK's `lock` option.**
   - `createClient(url, key, { auth: { lock } })` routes the SDK's own
     refresh and session writes through a lock function we supply.
   - Make that the same `revmate:auth-storage` Web Lock that sign-out
     uses, so every write and our compare-and-remove are serialised
     across tabs.
   - Pros: closes cases 1–2 at the source.
   - Cons:
     - `src/integrations/supabase/client.ts` is Lovable-generated, so the
       option must survive regeneration (or be applied in a wrapper);
     - lock timeouts must be tuned so a stuck tab can't freeze sign-in;
     - still needs a fallback where Web Locks are missing.
2. **Fenced (identity-keyed) storage adapter.**
   - A custom `storage` adapter that stores each login under its own
     member and session id, plus a small "current" pointer written with a
     generation number.
   - Removal deletes only the exact member/session record and clears the
     pointer only if it still holds that generation (compare by value).
     B's record can never be deleted by A's sign-out, even across tabs.
   - Pros: works without Web Locks.
   - Cons:
     - a migration for logins already saved;
     - the adapter must stay synchronous for the SDK;
     - more code to own;
     - must be proven on WebKit's storage behaviour.
3. **Single writer per device.**
   - One leader tab (elected with BroadcastChannel and a Web Lock) owns
     refresh and storage writes; the other tabs ask it.
   - Pros: strongest ordering.
   - Cons: the most complex option, and it adds latency when the leader
     is backgrounded or suspended on iOS.
4. **Native shell.**
   - Keep the login in the native secure store (Keychain or Keystore)
     behind one native call that does compare-and-delete atomically, and
     have the WebView use a bridge adapter.
   - Pros: atomic by construction.
   - Cons: native work, kept separate from the website, and it needs its
     own review.
5. **Fallback when no lock exists.**
   - Option A: allow a local-only sign-out that is honest about the risk,
     e.g. "signed out here; other open RevMate tabs may need closing",
     without claiming cross-tab safety.
   - Option B: keep blocking and tell the member to update their browser.
   - This is a product and safety decision for the user.

**Suggested order:** option 1 first, with option 5's honest fallback, then
option 2 if option 1 can't cover the SDK's paths, and option 4 for the
native app.

## Before resuming

- User decision on option 5 and on the native approach.
- Real platform QA with test accounts only: Safari/WebKit (iOS and macOS),
  Chrome, Firefox, the installed Home Screen app and the native shell.
  Cover two tabs, refresh during sign-out, and an OAuth return during
  sign-out.
- No SQL is involved. Migration 0118 stays held separately.
