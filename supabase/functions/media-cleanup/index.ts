// Removes deleted members' own uploaded files from storage (SQL 0116).
//
// POST, admins only (checked against the caller's sign-in with is_admin).
// Runs a few bounded batches: media_cleanup_claim hands out due files,
// media_cleanup_confirm re-checks them under the member's lock right before
// removal (still owned, own folder, nothing linking to them), the Storage
// API removes only the confirmed ones (never SQL DELETE), and
// media_cleanup_report records what really went. Failures retry later; the
// result says honestly how many are still pending or failed.
import { createClient } from "npm:@supabase/supabase-js@2";
import { runCleanup } from "./worker.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const url = Deno.env.get("SUPABASE_URL") ?? "";
const service = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "", {
  auth: { persistSession: false },
});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: who } = token ? await service.auth.getUser(token) : { data: { user: null } };
  if (!who.user) return json({ error: "Sign in" }, 401);
  const { data: isAdmin } = await service.rpc("is_admin", { check_user_id: who.user.id });
  if (isAdmin !== true) return json({ error: "Admins only" }, 403);

  try {
    const summary = await runCleanup({
      claim: async (limit) => {
        const { data, error } = await service.rpc("media_cleanup_claim", { p_limit: limit });
        if (error) throw new Error(error.message);
        return data ?? [];
      },
      confirm: async (items) => {
        const { data, error } = await service.rpc("media_cleanup_confirm", { p_items: items });
        if (error) throw new Error(error.message);
        return (data ?? []).map((r: { item_id: number; lease: string }) => ({
          id: Number(r.item_id),
          lease: r.lease,
        }));
      },
      remove: async (bucket, paths) => {
        const { data, error } = await service.storage.from(bucket).remove(paths);
        if (error) throw new Error(error.message);
        return (data ?? []).map((o: { name: string }) => o.name);
      },
      report: async (removed, failed) => {
        const { error } = await service.rpc("media_cleanup_report", {
          p_removed: removed,
          p_failed: failed,
        });
        if (error) throw new Error(error.message);
      },
    });
    return json({ ok: true, ...summary });
  } catch (e) {
    // Never echo raw errors (they can contain storage paths); log the kind only.
    console.error("media-cleanup failed:", e instanceof Error ? e.name : "unknown");
    return json({ ok: false, error: "Cleanup failed. It will be retried." }, 500);
  }
});
