// Private-scope guards for reports (0117) as merged with the live web code.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const sql = src("drizzle/migrations/0117_content_reports.sql");
const code = sql.replace(/--.*$/gm, ""); // comments may mention what is NOT done

describe("reports stay inside public scope", () => {
  test("the applied copy is byte-identical to the migration", () => {
    expect(src("sql-to-run/applied/71_content_reports.sql")).toBe(sql);
  });

  test("SQL never reads private messages, storage, auth emails or locations", () => {
    expect(code).not.toMatch(/public\.messages\b/);
    expect(code).not.toMatch(/\bstorage\./);
    expect(code).not.toMatch(/auth\.users/);
    expect(code).not.toMatch(/\bemail\b/i);
    expect(code).not.toMatch(/location|postcode|latitude|longitude/i);
  });

  test("only columns that exist live: no profiles.display_name or role", () => {
    expect(code).not.toMatch(/display_name/);
    expect(code).not.toMatch(/\b(p|rp|tp)\.role\b/);
  });

  test("only profile, comment and story can be reported", () => {
    const branches = [...code.matchAll(/(?:IF|ELSIF) p_type = '(\w+)'/g)].map((m) => m[1]);
    expect(branches).toEqual(["profile", "comment", "story"]);
    expect(code).toContain("RAISE EXCEPTION 'That can''t be reported here'");
  });

  test("admin preview gives no text, media or link for items that aren't public", () => {
    for (const why of ["removed", "account", "group", "private", "ended"]) {
      expect(code).toContain(`jsonb_build_object('hidden', '${why}')`);
    }
    // Content keys appear only in the ELSE (still public) branches.
    const admin = code.slice(code.indexOf("FUNCTION public.admin_content_reports"));
    const hiddenLines = admin.split("\n").filter((l) => l.includes("'hidden'"));
    for (const l of hiddenLines) expect(l).not.toMatch(/'text'|'media_url'|'post_id'/);
  });

  test("admin functions are not callable signed out", () => {
    expect(code).toContain(
      "REVOKE ALL ON FUNCTION public.admin_content_reports(text) FROM PUBLIC, anon;",
    );
    expect(code).toContain(
      "REVOKE ALL ON FUNCTION public.admin_review_content_report(uuid, text) FROM PUBLIC, anon;",
    );
  });

  test("chat report sends the profile only, never message text", () => {
    const chat = src("src/routes/messages.$username.tsx");
    const sheet = chat.slice(
      chat.indexOf("<ReportSheet"),
      chat.indexOf("/>", chat.indexOf("<ReportSheet")),
    );
    expect(sheet).toContain('type="profile"');
    expect(sheet).toContain("targetId={otherProfile.user_id}");
    expect(sheet).not.toMatch(/body|message|allMessages/);
  });

  test("the client sends only type, id, reason and trimmed words", () => {
    const m = src("src/lib/moderation.ts");
    const call = m.slice(
      m.indexOf('looseRpc("report_content"'),
      m.indexOf("});", m.indexOf('looseRpc("report_content"')),
    );
    expect(call.match(/p_\w+/g)).toEqual(["p_type", "p_id", "p_reason", "p_details"]);
  });
});
