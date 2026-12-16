import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { notificationHref } from "@/lib/notificationLinks";

// Phone push notifications open here. We look the notification up (members
// can only read their own), mark it read and jump to the exact page it's about.
export const Route = createFileRoute("/n/$id")({
  head: () => ({ meta: [{ title: "Opening… — RevMate" }, { name: "robots", content: "noindex" }] }),
  component: OpenNotification,
});

function OpenNotification() {
  const { id } = Route.useParams();
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading) return;
    let cancelled = false;
    const go = (href: string) => {
      if (!cancelled) void navigate({ href, replace: true });
    };
    if (!user) {
      go("/");
      return;
    }
    void (async () => {
      try {
        const { data } = await supabase
          .from("notifications")
          .select(
            "*, actor:profiles!notifications_actor_id_fkey(username), community_groups(slug, name)",
          )
          .eq("id", id)
          .maybeSingle();
        if (!data) return go("/");
        if (!data.read_at) {
          void supabase
            .from("notifications")
            .update({ read_at: new Date().toISOString() })
            .eq("id", id);
        }
        go(notificationHref(data));
      } catch {
        go("/");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, user, loading, navigate]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center" role="status">
      <Loader2 className="size-6 animate-spin text-muted-foreground" />
      <span className="sr-only">Opening your notification</span>
    </div>
  );
}
