import {
  MAX_PAGES,
  PAGE_SIZE,
  nextCursor,
  olderThan,
  uniqueById,
  type Cursor,
} from "../src/lib/notificationPages";
import { describe, expect, test } from "bun:test";
import { readFileSync } from "fs";
import { externalUpdateLink, notificationHref, safeAppPath } from "../src/lib/notificationLinks";
import { safeRedirect } from "../src/lib/authRedirect";
import {
  categoryOf,
  daySection,
  groupNotifications,
  matchesFilter,
  sectionGroups,
  unreadBundles,
} from "../src/lib/notificationGroups";

const src = (p: string) => readFileSync(`${import.meta.dir}/../${p}`, "utf8");

describe("same-site paths only", () => {
  const bad = [
    "/\\evil.example",
    "/\\/evil.example",
    "/\t/evil.example",
    "/\n/evil.example",
    "/\r\n//evil.example",
    "/%2f%2fevil.example",
    "/%5cevil.example",
    "/%5Cevil.example",
    "/x%00y",
    "/ evil",
    "\u0000/x",
    "/x\u2028",
    "//evil.example",
    "https://evil.example/x",
    "https://revmate.co.uk.evil.example/x",
    "https://revmate.co.uk//evil.example",
    "javascript:alert(1)",
    "",
    "x/y",
  ];
  for (const b of bad)
    test(`refuses ${JSON.stringify(b)}`, () => {
      expect(safeAppPath(b)).toBeNull();
      expect(safeRedirect(b)).toBeUndefined();
    });
  test("keeps ordinary app paths", () => {
    expect(safeAppPath("/marketplace/abc?type=car&sale=true#top")).toBe(
      "/marketplace/abc?type=car&sale=true#top",
    );
    expect(safeAppPath("https://revmate.co.uk/meets")).toBe("/meets");
    expect(safeAppPath("/a/../meets")).toBe("/meets");
    expect(safeRedirect("/marketplace?type=car&via=tt")).toBe("/marketplace?type=car");
    expect(safeRedirect("https://revmate.co.uk/meets")).toBeUndefined();
    expect(safeRedirect("/login?x=1")).toBeUndefined();
  });
});

describe("admin app-update links", () => {
  const n = (url: string) => ({ kind: "app_update", action_url: url });
  test("only app store hosts, https, no credentials or ports", () => {
    expect(externalUpdateLink(n("https://apps.apple.com/gb/app/revmate/id1"))?.host).toBe(
      "apps.apple.com",
    );
    expect(externalUpdateLink(n("https://play.google.com/store/apps/details?id=x"))?.host).toBe(
      "play.google.com",
    );
    for (const u of [
      "https://evil.example/x",
      "http://apps.apple.com/x",
      "https://user:pw@apps.apple.com/x",
      "https://apps.apple.com:8443/x",
      "https://apps.apple.com.evil.example/x",
      "https://apps.apple.com/\tx",
      "javascript:alert(1)",
    ])
      expect(externalUpdateLink(n(u))).toBeNull();
    expect(externalUpdateLink({ kind: "like", action_url: "https://apps.apple.com/x" })).toBeNull();
  });
  test("notificationHref never returns an outside URL", () => {
    const base = { post_id: null, actor: null, community_groups: null };
    expect(
      notificationHref({ ...base, kind: "app_update", action_url: "https://apps.apple.com/x" }),
    ).toBe("/legal/updates");
    expect(
      notificationHref({ ...base, kind: "app_update", action_url: "https://evil.example/x" }),
    ).toBe("/");
  });
});

const row = (id: string, kind: string, at: string, read = false, post: string | null = null) => ({
  id,
  kind,
  created_at: at,
  read_at: read ? at : null,
  post_id: post,
  garage_car_id: null,
  action_url: null,
});

describe("Activity grouping", () => {
  const now = new Date("2026-12-24T12:00:00Z");
  test("likes on one post still bundle; read and unread stay apart; order kept", () => {
    const list = [
      row("1", "like", "2026-12-24T11:00:00Z", false, "p"),
      row("2", "like", "2026-12-24T10:00:00Z", false, "p"),
      row("3", "message", "2026-12-24T09:00:00Z"),
      row("4", "like", "2026-12-23T09:00:00Z", true, "p"),
    ];
    const g = groupNotifications(list);
    expect(g.map((x) => x.items.map((i) => i.id))).toEqual([["1", "2"], ["3"], ["4"]]);
    expect(unreadBundles(list)).toBe(2);
    expect(sectionGroups(g, now).map((s) => [s.title, s.groups.length])).toEqual([
      ["Today", 2],
      ["Yesterday", 1],
    ]);
  });
  test("UK days, across midnight and the clocks changing", () => {
    expect(daySection("2026-12-24T00:30:00Z", now)).toBe("Today");
    expect(daySection("2026-12-23T23:59:00Z", now)).toBe("Yesterday");
    expect(daySection("2026-12-22T23:59:00Z", now)).toBe("Earlier");
    // 30 March 2026 00:30 BST is still 29 March 23:30 UTC.
    const bst = new Date("2026-03-30T08:00:00Z");
    expect(daySection("2026-03-29T23:30:00Z", bst)).toBe("Today");
    expect(daySection("2026-03-29T22:30:00Z", bst)).toBe("Yesterday");
    expect(daySection("not a date", now)).toBe("Earlier");
  });
  test("filters and categories", () => {
    expect(categoryOf("message")).toBe("messages");
    expect(categoryOf("offer")).toBe("marketplace");
    expect(categoryOf("search_alert")).toBe("marketplace");
    expect(categoryOf("mot_reminder")).toBe("garage");
    expect(categoryOf("comment")).toBe("community");
    expect(categoryOf("something_new")).toBe("community");
    expect(matchesFilter(row("1", "like", "x", true), "unread")).toBe(false);
    expect(matchesFilter(row("1", "like", "x"), "unread")).toBe(true);
  });
});

const c = src("src/components/NotificationCenter.tsx");
describe("Activity panel", () => {
  test("query: own account (explicit filter too), newest first, pages of 50, public actor fields only", () => {
    expect(c).toContain('queryKey: ["notifications", userId]');
    expect(c).toContain('.eq("user_id", uid)');
    expect(c).toContain("const uid = queryKey[1] as string;");
    expect(c).toContain(".filter((n) => n.user_id === uid)");
    expect(c).toContain('.order("created_at", { ascending: false })');
    expect(c).toContain('.order("id", { ascending: false })');
    expect(c).toContain(".limit(PAGE_SIZE)");
    expect(c).toContain("getNextPageParam: nextCursor");
    expect(c).toContain("actor:profiles!notifications_actor_id_fkey(username, avatar_url)");
    expect(c).toContain("refetchInterval: 15000");
    expect(c).toContain("filter: `user_id=eq.${user.id}`");
  });
  test("writes stay scoped to the member and to read_at", () => {
    expect(c).toMatch(
      /\.update\(\{ read_at: new Date\(\)\.toISOString\(\) \}\)\s*\.eq\("user_id", userId\)/,
    );
    expect(c).toMatch(/\.delete\(\)\s*\.eq\("user_id", userId\)/);
  });
  test("success only after a confirmed write; failures offer retry", () => {
    expect(c).toMatch(/const ok = await markRead\(\);[\s\S]*?if \(ok\) showSuccess\(/);
    expect(c).toContain("Couldn't mark them as read.");
    expect(c).toContain("Couldn't clear this.");
    const f = src("src/components/NotificationSettingsForm.tsx");
    expect(f).toMatch(/await saveNotificationSettings\(userId, next\);[\s\S]*?showSuccess\(/);
    expect(f).toMatch(/catch \{[\s\S]*?setShown\(confirmed\.current\);/);
  });
  test("outside links need a confirming tap and open safely", () => {
    expect(c).toContain('rel="noopener noreferrer"');
    expect(c).toContain("outside RevMate");
  });
  test("44px actions and a labelled clear button", () => {
    expect(c).toContain("aria-label={`Clear: ${text}`}");
    expect(c).toMatch(/size-11 shrink-0 items-center justify-center rounded-full/);
  });
  test("Uiverse credit and licence are kept", () => {
    const s = src("src/components/SuccessCard.tsx");
    expect(s).toContain("by seyed-mohsen-mousavi");
    expect(s).toContain("https://uiverse.io/seyed-mohsen-mousavi/wicked-chipmunk-81");
    expect(s).toContain("MIT License, Copyright (c) seyed-mohsen-mousavi (SEYED).");
  });
});

describe("older activity pages", () => {
  const rows = Array.from({ length: 137 }, (_, i) => ({
    // Lots of identical timestamps to prove ties aren't skipped or repeated.
    created_at: `2026-12-${String(20 - Math.floor(i / 10)).padStart(2, "0")}T10:00:00+00:00`,
    id: `00000000-0000-4000-8000-${String(999 - i).padStart(12, "0")}`,
  }));
  // What the PostgREST filter from olderThan() means.
  const after = (c: Cursor) => (r: (typeof rows)[number]) =>
    r.created_at < c.at || (r.created_at === c.at && r.id < c.id);

  test("paging with the cursor returns every row exactly once, newest first", () => {
    const pages: (typeof rows)[] = [];
    let cursor: Cursor | undefined | null = null;
    while (cursor !== undefined) {
      const page = rows.filter(cursor ? after(cursor) : () => true).slice(0, PAGE_SIZE);
      pages.push(page);
      cursor = nextCursor(page, pages);
    }
    const all = uniqueById(pages.flat());
    expect(all.length).toBe(137);
    expect(all.map((r) => r.id)).toEqual(rows.map((r) => r.id));
  });

  test("stops at the cap and says so instead of implying full history", () => {
    const page = rows.slice(0, PAGE_SIZE);
    expect(
      nextCursor(
        page,
        Array.from({ length: MAX_PAGES }, () => page),
      ),
    ).toBeUndefined();
    expect(nextCursor(rows.slice(0, 10), [rows.slice(0, 10)])).toBeUndefined();
    expect(c).toContain("Older activity isn't shown here.");
    expect(c).toContain("Show older");
  });

  test("the filter is quoted PostgREST syntax and can't be broken out of", () => {
    expect(olderThan({ at: "2026-12-20T10:00:00+00:00", id: "abc" })).toBe(
      'created_at.lt."2026-12-20T10:00:00+00:00",and(created_at.eq."2026-12-20T10:00:00+00:00",id.lt."abc")',
    );
    expect(olderThan({ at: 'x",id.gt."', id: "a\\b" })).not.toContain('x",');
  });

  test("older unread items still count and never read as caught up", () => {
    expect(c).toContain('queryKey: ["notifications", userId, "unread-count"]');
    expect(c).toMatch(/count: "exact", head: true \}\)\s*\.eq\("user_id"/);
    expect(c).toContain("unreadBundles(list) + olderUnread");
    expect(c).toContain("Your unread items are further back");
  });
});

describe("account changes and async completions", () => {
  test("Activity writes check they're still for the same member before showing anything", () => {
    expect(c).toMatch(/const ok = await markRead\(\);\s*if \(!stillHere\(\)\) return;/);
    expect(c).toMatch(/catch \{\s*ok = false;\s*\}\s*if \(!stillHere\(\)\) return;/);
    expect(c).toContain("const stillHere = () => live.current && currentUid.current === userId;");
  });
  test("settings are keyed by account and ignore late saves", () => {
    const f = src("src/components/NotificationSettingsForm.tsx");
    expect(f).toContain("<SettingsForAccount key={userId} userId={userId} />");
    expect(f).toMatch(/savingRef\.current = false;\s*if \(!stillHere\(\)\) return;/);
    expect(f).toContain("if (!savingRef.current) setShown(s);");
  });
});

describe("external update rows and filters", () => {
  test("leaving RevMate is a button that opens a confirm, read only after Open", () => {
    expect(c).toMatch(/\{external \? \(\s*\/\/[^\n]*\n[^\n]*\n\s*<button/);
    expect(c).not.toContain("href={external ? external.url : href}");
    expect(c).toMatch(/rel="noopener noreferrer"\s*onClick=\{\(\) => \{[\s\S]*?onMarkRead\(ids\)/);
  });
  test("filters are 44px toggle buttons; motion respects reduced motion", () => {
    expect(c).toContain("aria-pressed={filter === t.id}");
    expect(c).not.toContain('role="tab"');
    expect(c).toMatch(/inline-flex min-h-11 shrink-0/);
    for (const m of c.match(/animate-(spin|pulse)[^"`]*/g) ?? [])
      expect(m).toContain("motion-reduce:animate-none");
  });
  test("going to another page (or Back) closes the panel", () => {
    expect(c).toContain("useEffect(() => setOpen(false), [userId, location]);");
  });
});

describe("unread count unknown and polling", () => {
  test("a failed or missing count is unknown, never 'all caught up'", () => {
    expect(c).toContain(
      "const unreadKnown = unreadCount.data !== undefined && !unreadCount.isError;",
    );
    expect(c).toMatch(
      /filter === "unread" && !unreadKnown\s*\? "No unread items in what's loaded"/,
    );
    expect(c).toContain("We couldn't check for older unread items.");
    // Mark all read stays available when unknown.
    expect(c).toContain("disabled={(unreadKnown && !unread && !olderUnread) || marking}");
  });
  test("older pages are dropped from the cache when Activity closes", () => {
    expect(c).toMatch(
      /if \(open \|\| !userId\) return;[\s\S]*?pages: d\.pages\.slice\(0, 1\), pageParams: d\.pageParams\.slice\(0, 1\)/,
    );
  });
});
