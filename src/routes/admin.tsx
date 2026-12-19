import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Car,
  FileWarning,
  Megaphone,
  MessagesSquare,
  Newspaper,
  Store,
  BadgePercent,
  Shield,
  ShieldCheck,
  Trash2,
  UserCog,
  Trophy,
  Handshake,
  Rocket,
  PoundSterling,
  TrendingUp,
  Share2,
  ShoppingCart as ShoppingCartIcon,
  ArrowLeft,
  ChevronRight,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useProfile } from "@/hooks/useProfile";
import { carLabel, carPath, fetchCars, setCarStatus, yearRange } from "@/lib/cars";
import { deletePost } from "@/lib/posts";
import {
  addProtectedTerm,
  deleteProtectedTerm,
  fetchAdminProfiles,
  fetchAdminReports,
  fetchGarageOwnerIds,
  fetchProtectedTerms,
  reviewReport,
  setProtectedTermActive,
  updateAccountAccess,
  adminDeleteAccount,
  fetchAdminPushStatus,
  updateProfileRole,
} from "@/lib/moderation";
import { displayUsernameWithoutAt } from "@/lib/usernames";
import { sendAppUpdate } from "@/lib/notifications";
import { useAnnouncementsFeature, useEngagementFeatures, useSocialFeatures } from "@/lib/features";
import { AdminChallenges } from "@/components/AdminChallenges";
import { AdminPartners } from "@/components/AdminPartners";
import { AdminAnnouncements } from "@/components/AdminAnnouncements";
import { AdminNews } from "@/components/AdminNews";
import { AdminBusinesses } from "@/components/AdminBusinesses";
import { AdminAds } from "@/components/AdminAds";
import { AdminLaunch } from "@/components/AdminLaunch";
import { AdminMoney } from "@/components/AdminMoney";
import { AdminMarketing } from "@/components/AdminMarketing";
import { AdminTeamInbox } from "@/components/AdminTeamInbox";
import { AdminPromote } from "@/components/AdminPromote";
import { AdminShopsAi } from "@/components/AdminShopsAi";
import { AdminStore } from "@/components/AdminStore";
import { useMoneyFeature } from "@/lib/money";
import { useLaunchKitFeature } from "@/lib/launch";
import { useBusinessesFeature } from "@/lib/businesses";
import { useNewsFeature } from "@/lib/news";
import { useMarketplaceFeatures } from "@/lib/marketplace";
import { setVerifiedType, type VerifiedType } from "@/lib/social";
import { useVerifiedProfiles } from "@/components/VerifiedBadge";

export const Route = createFileRoute("/admin")({
  // The server can't see the login (it's stored on the device), so this only
  // runs in the browser; AdminAccess below covers opening /admin directly.
  beforeLoad: async () => {
    if (typeof window === "undefined") return;
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session?.user) throw redirect({ to: "/" });
    const { data: profile } = await supabase
      .from("profiles")
      .select("role, account_status")
      .eq("user_id", session.user.id)
      .maybeSingle();
    if (profile?.role !== "admin" || profile.account_status !== "active")
      throw redirect({ to: "/" });
  },
  head: () => ({
    meta: [
      { name: "robots", content: "noindex, nofollow" },
      { title: "Safety & Admin — RevMate" },
      {
        name: "description",
        content: "Moderate RevMate reports, accounts, protected terms and car pages.",
      },
      { property: "og:title", content: "Safety & Admin — RevMate" },
      {
        property: "og:description",
        content: "Moderate RevMate reports, accounts, protected terms and car pages.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): { section?: AdminSection } =>
    typeof search["section"] === "string" &&
    (ADMIN_SECTIONS as readonly string[]).includes(search["section"])
      ? { section: search["section"] as AdminSection }
      : {},
  component: AdminAccess,
});

const ADMIN_SECTIONS = [
  "inbox",
  "launch",
  "money",
  "marketing",
  "promote",
  "shops",
  "store",
  "reports",
  "people",
  "protect",
  "updates",
  "news",
  "businesses",
  "ads",
  "cars",
  "challenges",
  "partners",
] as const;
type AdminSection = (typeof ADMIN_SECTIONS)[number];

type AdminTool = {
  id: AdminSection;
  group: string;
  title: string;
  blurb: string;
  icon: LucideIcon;
};

/** Shows the admin tools only once the signed-in account is confirmed as an active admin. */
function AdminAccess() {
  const { user, loading } = useAuth();
  const { data: profile, isLoading } = useProfile();
  const navigate = useNavigate();
  const allowed = profile?.role === "admin" && profile.account_status === "active";
  const denied = !loading && (!user || (!isLoading && !allowed));

  useEffect(() => {
    if (denied) void navigate({ to: "/", replace: true });
  }, [denied, navigate]);

  if (!allowed) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10 text-sm text-muted-foreground">
        Checking access…
      </main>
    );
  }
  return <AdminPage />;
}

function AdminPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const search = Route.useSearch();
  const announcementsOn = useAnnouncementsFeature();
  const newsOn = useNewsFeature();
  const businessesOn = useBusinessesFeature();
  const launchOn = useLaunchKitFeature();
  const moneyOn = useMoneyFeature();
  const [reportFilter, setReportFilter] = useState<"open" | "all">("open");
  const [peopleSearch, setPeopleSearch] = useState("");
  const [newTerm, setNewTerm] = useState("");
  const [newTermType, setNewTermType] = useState<"word" | "phrase">("phrase");
  const [updateMessage, setUpdateMessage] = useState("");
  const [updateUrl, setUpdateUrl] = useState("/");
  const [sendingUpdate, setSendingUpdate] = useState(false);
  const social = useSocialFeatures();
  const engagement = useEngagementFeatures();
  const market = useMarketplaceFeatures();
  const verifiedProfiles = useVerifiedProfiles();

  async function changeVerified(userId: string, username: string, value: VerifiedType | null) {
    try {
      await setVerifiedType(userId, value);
      await queryClient.invalidateQueries({ queryKey: ["verified-profiles"] });
      toast.success(
        value
          ? `${displayUsernameWithoutAt(username)} is now a verified ${value}`
          : `Removed ${displayUsernameWithoutAt(username)}'s badge`,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't update the badge");
    }
  }

  const reportsQuery = useQuery({ queryKey: ["admin", "reports"], queryFn: fetchAdminReports });
  const profilesQuery = useQuery({ queryKey: ["admin", "profiles"], queryFn: fetchAdminProfiles });
  const garageOwnersQuery = useQuery({
    queryKey: ["admin", "garage-owner-ids"],
    queryFn: fetchGarageOwnerIds,
  });
  const pushQuery = useQuery({
    queryKey: ["admin", "push-status"],
    queryFn: fetchAdminPushStatus,
    staleTime: 60_000,
  });
  const termsQuery = useQuery({
    queryKey: ["admin", "protected-terms"],
    queryFn: fetchProtectedTerms,
  });
  const carsQuery = useQuery({ queryKey: ["cars", ""], queryFn: () => fetchCars() });

  const reportCountByAccount = useMemo(() => {
    const counts = new Map<string, { total: number; reporters: Set<string> }>();
    for (const report of reportsQuery.data ?? []) {
      const current = counts.get(report.reported_user_id) ?? {
        total: 0,
        reporters: new Set<string>(),
      };
      current.total += 1;
      current.reporters.add(report.reporter_id);
      counts.set(report.reported_user_id, current);
    }
    return counts;
  }, [reportsQuery.data]);

  const visibleReports = (reportsQuery.data ?? []).filter(
    (report) => reportFilter === "all" || report.status === "open",
  );
  const visibleProfiles = (profilesQuery.data ?? []).filter((profile) =>
    profile.username.toLowerCase().includes(peopleSearch.trim().toLowerCase()),
  );

  function refreshSafety() {
    queryClient.invalidateQueries({ queryKey: ["admin"] });
    queryClient.invalidateQueries({ queryKey: ["feed"] });
  }

  async function deleteForGood(userId: string, username: string) {
    const name = displayUsernameWithoutAt(username);
    const typed = window.prompt(
      `Delete ${name} for good? This erases their account, posts, cars and messages and can't be undone.\n\nType their username (${name}) to confirm:`,
    );
    if (typed === null) return;
    if (typed.trim().replace(/^@/, "").toLowerCase() !== name.toLowerCase()) {
      toast.error("The username didn't match, so nothing was deleted.");
      return;
    }
    try {
      await adminDeleteAccount(userId);
      refreshSafety();
      void queryClient.invalidateQueries({ queryKey: ["admin"] });
      toast.success(`${name}'s account has been deleted.`);
    } catch (error) {
      const message = (error as { message?: string })?.message ?? "";
      toast.error(
        /function|schema cache/i.test(message)
          ? "Deleting accounts needs the new SQL (step 48) to be run first."
          : message || "Couldn't delete this account.",
      );
    }
  }

  async function changeAccess(
    userId: string,
    username: string,
    status: "active" | "banned" | "removed",
  ) {
    if (userId === user?.id && status !== "active") {
      toast.error("You cannot restrict your own admin account.");
      return false;
    }
    const action = status === "active" ? "restore" : status;
    const note =
      status === "active"
        ? ""
        : window.prompt(`Reason to ${action} ${displayUsernameWithoutAt(username)}:`)?.trim();
    if (status !== "active" && !note) return false;
    if (
      !window.confirm(
        `${action[0]!.toUpperCase()}${action.slice(1)} ${displayUsernameWithoutAt(username)}?`,
      )
    )
      return false;
    try {
      await updateAccountAccess(userId, status, note ?? "");
      refreshSafety();
      toast.success(`${displayUsernameWithoutAt(username)} is now ${status}.`);
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't update the account");
      return false;
    }
  }

  async function changeRole(userId: string, username: string, role: "user" | "admin") {
    if (userId === user?.id && role === "user") {
      toast.error("You cannot remove your own admin access.");
      return;
    }
    if (
      !window.confirm(
        `${role === "admin" ? "Make" : "Remove"} ${displayUsernameWithoutAt(username)} ${role === "admin" ? "an admin" : "from admins"}?`,
      )
    )
      return;
    try {
      await updateProfileRole(userId, role);
      refreshSafety();
      toast.success("Admin access updated.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't update admin access");
    }
  }

  async function removeReportedPost(reportId: string, postId: string | null) {
    if (!postId || !window.confirm("Delete this reported post permanently?")) return;
    try {
      await deletePost(postId);
      await reviewReport(reportId, "actioned");
      refreshSafety();
      toast.success("Post deleted and report actioned.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't remove the post");
    }
  }

  async function actionReportedAccount(
    reportId: string,
    userId: string,
    username: string,
    status: "banned" | "removed",
  ) {
    const changed = await changeAccess(userId, username, status);
    if (!changed) return;
    try {
      await reviewReport(reportId, "actioned");
      refreshSafety();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't close the report");
    }
  }

  async function addTerm(e: React.FormEvent) {
    e.preventDefault();
    if (!user || newTerm.trim().length < 2) return;
    try {
      await addProtectedTerm(user.id, newTerm, newTermType);
      setNewTerm("");
      queryClient.invalidateQueries({ queryKey: ["admin", "protected-terms"] });
      toast.success("Protection rule added.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't add that rule");
    }
  }

  async function publishAppUpdate(e: React.FormEvent) {
    e.preventDefault();
    const message = updateMessage.trim();
    const url = updateUrl.trim() || "/";
    if (message.length < 4 || sendingUpdate) return;
    if (!window.confirm("Send this in-app update to every active RevMate account?")) return;
    setSendingUpdate(true);
    try {
      const sent = await sendAppUpdate(message, url);
      setUpdateMessage("");
      setUpdateUrl("/");
      toast.success(`Update sent to ${sent} active account${sent === 1 ? "" : "s"}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't send the update");
    } finally {
      setSendingUpdate(false);
    }
  }

  const openReports = (reportsQuery.data ?? []).filter((r) => r.status === "open").length;
  const tools: AdminTool[] = [
    {
      id: "reports",
      group: "Safety",
      title: "Reports",
      blurb: openReports ? `${openReports} open to review` : "Reported posts and accounts",
      icon: FileWarning,
    },
    {
      id: "people",
      group: "Safety",
      title: "People",
      blurb: "Accounts, bans and badges",
      icon: UserCog,
    },
    {
      id: "protect",
      group: "Safety",
      title: "Protect posts",
      blurb: "Blocked words and phrases",
      icon: Shield,
    },
    {
      id: "updates",
      group: "Content",
      title: "App updates",
      blurb: "Announcements and in-app messages",
      icon: Megaphone,
    },
    ...(newsOn
      ? [
          {
            id: "news" as const,
            group: "Content",
            title: "RevMate News",
            blurb: "News posts in the feed",
            icon: Newspaper,
          },
        ]
      : []),
    {
      id: "cars",
      group: "Content",
      title: "Car pages",
      blurb: "Approve, hide and tidy car pages",
      icon: Car,
    },
    ...(engagement
      ? [
          {
            id: "challenges" as const,
            group: "Content",
            title: "Challenges",
            blurb: "Weekly challenges and sponsors",
            icon: Trophy,
          },
        ]
      : []),
    ...(moneyOn
      ? [
          {
            id: "money" as const,
            group: "Money & selling",
            title: "Money",
            blurb: "Payments, prices, deals",
            icon: PoundSterling,
          },
          {
            id: "store" as const,
            group: "Money & selling",
            title: "Store",
            blurb: "Orders, products and suppliers",
            icon: ShoppingCartIcon,
          },
          {
            id: "shops" as const,
            group: "Money & selling",
            title: "Shops & AI",
            blurb: "Shop applications and AI diagnosis use",
            icon: Store,
          },
        ]
      : []),
    ...(businessesOn
      ? [
          {
            id: "businesses" as const,
            group: "Money & selling",
            title: "Businesses",
            blurb: "Local businesses and reviews",
            icon: Store,
          },
          {
            id: "ads" as const,
            group: "Money & selling",
            title: "Ads",
            blurb: "Business adverts",
            icon: BadgePercent,
          },
        ]
      : []),
    ...(market
      ? [
          {
            id: "partners" as const,
            group: "Money & selling",
            title: "Partners",
            blurb: "Marketplace partners and featured listings",
            icon: Handshake,
          },
        ]
      : []),
    {
      id: "inbox",
      group: "Growth",
      title: "Team inbox",
      blurb: "Message members as RevMate Team",
      icon: MessagesSquare,
    },
    {
      id: "promote",
      group: "Growth",
      title: "Promote",
      blurb: "Share links and ready-made posts",
      icon: Share2,
    },
    ...(launchOn
      ? [
          {
            id: "launch" as const,
            group: "Growth",
            title: "Launch",
            blurb: "Sign-ups, feedback and Founding members",
            icon: Rocket,
          },
        ]
      : []),
    ...(moneyOn
      ? [
          {
            id: "marketing" as const,
            group: "Growth",
            title: "Marketing",
            blurb: "Campaign links, TikTok Pixel, app stores",
            icon: TrendingUp,
          },
        ]
      : []),
  ];
  const open = tools.find((tool) => tool.id === search.section);

  if (!open) {
    const groups = [...new Set(tools.map((tool) => tool.group))];
    return (
      <main className="mx-auto max-w-4xl px-4 py-5 sm:py-8">
        <h1 className="text-2xl font-bold tracking-tight">Safety & Admin</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">Pick a section to open its tools.</p>
        <div className="grid gap-x-6 md:grid-cols-2">
          {groups.map((group) => (
            <section key={group} className="mt-6 min-w-0">
              <h2 className="px-1 text-sm font-bold text-muted-foreground">{group}</h2>
              <ul className="mt-2 divide-y divide-border overflow-hidden rounded-2xl bg-card shadow-sm ring-1 ring-border">
                {tools
                  .filter((tool) => tool.group === group)
                  .map((tool) => (
                    <li key={tool.id}>
                      <Link
                        to="/admin"
                        search={{ section: tool.id }}
                        className="flex items-center gap-3 px-3 py-3 transition-colors hover:bg-accent"
                      >
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted">
                          <tool.icon className="size-5" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold leading-tight">{tool.title}</span>
                          <span className="block truncate text-sm text-muted-foreground">
                            {tool.blurb}
                          </span>
                        </span>
                        {tool.id === "reports" && openReports > 0 && (
                          <span className="flex min-w-6 shrink-0 items-center justify-center rounded-full bg-destructive px-1.5 py-0.5 text-xs font-bold text-white">
                            {openReports > 99 ? "99+" : openReports}
                          </span>
                        )}
                        <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
                      </Link>
                    </li>
                  ))}
              </ul>
            </section>
          ))}
        </div>
      </main>
    );
  }

  const section = open.id;
  return (
    <main className="mx-auto max-w-6xl px-4 pb-8">
      <header className="sticky top-0 z-10 -mx-4 flex items-center gap-2 border-b border-border bg-background/95 px-2 py-2 backdrop-blur sm:static sm:mx-0 sm:mt-6 sm:border-0 sm:px-0">
        <Link
          to="/admin"
          aria-label="Back to admin"
          className="flex size-10 shrink-0 items-center justify-center rounded-full hover:bg-accent"
        >
          <ArrowLeft className="size-5" />
        </Link>
        <h1 className="truncate text-lg font-bold">{open.title}</h1>
      </header>

      {section === "launch" && launchOn && <AdminLaunch />}
      {section === "money" && moneyOn && <AdminMoney />}
      {section === "marketing" && moneyOn && <AdminMarketing />}
      {section === "inbox" && <AdminTeamInbox />}
      {section === "promote" && <AdminPromote />}
      {section === "store" && moneyOn && <AdminStore />}
      {section === "shops" && moneyOn && <AdminShopsAi />}

      {section === "reports" && (
        <section className="mt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">Reported posts</h2>
              <p className="text-sm text-muted-foreground">
                Accounts with more than five reports are highlighted for review.
              </p>
            </div>
            <select
              value={reportFilter}
              onChange={(e) => setReportFilter(e.target.value as typeof reportFilter)}
              className="rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="open">Open reports</option>
              <option value="all">All reports</option>
            </select>
          </div>
          {reportsQuery.isLoading && (
            <p className="mt-5 text-sm text-muted-foreground">Loading reports…</p>
          )}
          <div className="mt-5 space-y-4">
            {visibleReports.map((report) => {
              const accountReports = reportCountByAccount.get(report.reported_user_id);
              const escalation = (accountReports?.total ?? 0) > 5;
              const ownsCar = garageOwnersQuery.data?.has(report.reported_user_id) ?? false;
              return (
                <article
                  key={report.id}
                  className={`rounded-xl border bg-card p-5 ${escalation ? "border-amber-500/60" : "border-border"}`}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-destructive/10 px-2 py-1 text-xs font-semibold text-destructive">
                      {report.reason.replaceAll("_", " ")}
                    </span>
                    <span className="rounded-full bg-muted px-2 py-1 text-xs text-muted-foreground">
                      {report.status}
                    </span>
                    {ownsCar && (
                      <span className="rounded-full bg-primary/10 px-2 py-1 text-xs font-medium text-primary">
                        Car owner
                      </span>
                    )}
                    {escalation && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
                        <AlertTriangle className="size-3.5" /> Review account for removal
                      </span>
                    )}
                  </div>
                  <p className="mt-3 whitespace-pre-wrap text-sm">
                    {report.posts?.body ?? "This post has already been removed."}
                  </p>
                  {report.details && (
                    <p className="mt-2 text-sm text-muted-foreground">
                      Reporter note: {report.details}
                    </p>
                  )}
                  <p className="mt-3 text-xs text-muted-foreground">
                    Posted by{" "}
                    {displayUsernameWithoutAt(report.reported_profile?.username, "unknown")} ·
                    reported by {displayUsernameWithoutAt(report.reporter?.username, "unknown")} ·{" "}
                    {accountReports?.total ?? 0} total reports from{" "}
                    {accountReports?.reporters.size ?? 0} people
                  </p>
                  {report.status === "open" && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        onClick={() => removeReportedPost(report.id, report.post_id)}
                        disabled={!report.post_id}
                        className="inline-flex items-center gap-1.5 rounded-md bg-destructive px-3 py-2 text-xs font-semibold text-white disabled:opacity-40"
                      >
                        <Trash2 className="size-3.5" /> Delete post
                      </button>
                      <button
                        onClick={() =>
                          actionReportedAccount(
                            report.id,
                            report.reported_user_id,
                            report.reported_profile?.username ?? "user",
                            "banned",
                          )
                        }
                        className="rounded-md border border-destructive/40 px-3 py-2 text-xs font-semibold text-destructive"
                      >
                        Ban account
                      </button>
                      <button
                        onClick={() =>
                          actionReportedAccount(
                            report.id,
                            report.reported_user_id,
                            report.reported_profile?.username ?? "user",
                            "removed",
                          )
                        }
                        className="rounded-md border border-input px-3 py-2 text-xs font-semibold hover:bg-accent"
                      >
                        Remove profile
                      </button>
                      <button
                        onClick={async () => {
                          try {
                            await reviewReport(report.id, "dismissed");
                            refreshSafety();
                          } catch {
                            toast.error("Couldn't dismiss report");
                          }
                        }}
                        className="rounded-md border border-input px-3 py-2 text-xs hover:bg-accent"
                      >
                        Dismiss report
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
          {!reportsQuery.isLoading && visibleReports.length === 0 && (
            <div className="mt-5 rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">
              No reports in this view.
            </div>
          )}
        </section>
      )}

      {section === "people" && (
        <section className="mt-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">People & access</h2>
              <p className="text-sm text-muted-foreground">
                Ban, restore, remove, or grant admin access. Removed or banned accounts can then be
                deleted for good.
              </p>
            </div>
            <input
              value={peopleSearch}
              onChange={(e) => setPeopleSearch(e.target.value)}
              placeholder="Search username"
              className="rounded-md border border-input bg-background px-3 py-2 text-sm"
            />
          </div>
          <div className="mt-5 divide-y divide-border rounded-xl border border-border">
            {visibleProfiles.map((profile) => {
              const count = reportCountByAccount.get(profile.user_id)?.total ?? 0;
              return (
                <div key={profile.user_id} className="flex flex-wrap items-center gap-3 p-4">
                  <div className="min-w-48 flex-1">
                    <Link
                      to="/u/$username"
                      params={{ username: profile.username }}
                      className="font-semibold hover:underline"
                    >
                      {displayUsernameWithoutAt(profile.username)}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      {profile.role} · {profile.account_status} · {count} reports ·{" "}
                      {garageOwnersQuery.data?.has(profile.user_id)
                        ? "owns a car"
                        : "no garage car"}
                    </p>
                    {pushQuery.data !== undefined && (
                      <p className="mt-1 text-xs">
                        {pushQuery.data === null ? (
                          <span className="text-muted-foreground">Notifications: needs SQL step 48</span>
                        ) : pushQuery.data.has(profile.user_id) ? (
                          <span className="font-medium text-emerald-600 dark:text-emerald-400">
                            Phone notifications on
                            {pushQuery.data.get(profile.user_id)!.devices > 1
                              ? ` (${pushQuery.data.get(profile.user_id)!.devices} devices)`
                              : ""}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">Phone notifications off</span>
                        )}
                      </p>
                    )}
                    {profile.moderation_note && (
                      <p className="mt-1 text-xs text-destructive">
                        Admin note: {profile.moderation_note}
                      </p>
                    )}
                  </div>
                  <button
                    onClick={() =>
                      changeRole(
                        profile.user_id,
                        profile.username,
                        profile.role === "admin" ? "user" : "admin",
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-md border border-input px-3 py-2 text-xs font-medium hover:bg-accent"
                  >
                    <ShieldCheck className="size-3.5" />{" "}
                    {profile.role === "admin" ? "Remove admin" : "Make admin"}
                  </button>
                  {social && (
                    <select
                      value={verifiedProfiles?.get(profile.user_id) ?? ""}
                      onChange={(e) =>
                        void changeVerified(
                          profile.user_id,
                          profile.username,
                          (e.target.value || null) as VerifiedType | null,
                        )
                      }
                      aria-label={`Verified badge for ${displayUsernameWithoutAt(profile.username)}`}
                      className="rounded-md border border-input bg-background px-2 py-2 text-xs"
                    >
                      <option value="">No badge</option>
                      <option value="club">Verified club</option>
                      <option value="trader">Verified trader</option>
                      <option value="creator">Verified creator</option>
                    </select>
                  )}
                  {profile.account_status === "active" ? (
                    <>
                      <button
                        onClick={() => changeAccess(profile.user_id, profile.username, "banned")}
                        className="rounded-md border border-destructive/40 px-3 py-2 text-xs text-destructive"
                      >
                        Ban
                      </button>
                      <button
                        onClick={() => changeAccess(profile.user_id, profile.username, "removed")}
                        className="rounded-md bg-destructive px-3 py-2 text-xs font-semibold text-white"
                      >
                        Remove
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => changeAccess(profile.user_id, profile.username, "active")}
                        className="rounded-md bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground"
                      >
                        Restore
                      </button>
                      {profile.role !== "admin" && (
                        <button
                          onClick={() => void deleteForGood(profile.user_id, profile.username)}
                          className="rounded-md bg-destructive px-3 py-2 text-xs font-semibold text-white"
                        >
                          Delete for good
                        </button>
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {section === "challenges" && engagement && user && <AdminChallenges userId={user.id} />}
      {section === "partners" && market && user && <AdminPartners userId={user.id} />}

      {section === "protect" && (
        <section className="mt-6">
          <h2 className="text-lg font-semibold">Protect Posts</h2>
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
            Add words or phrases commonly used by spam accounts. RevMate blocks matching posts
            before publication. The normal word “sex” is not blocked by default; use specific spam
            language to avoid blocking legitimate car discussions.
          </p>
          <form
            onSubmit={addTerm}
            className="mt-5 flex flex-wrap gap-2 rounded-xl border border-border bg-card p-4"
          >
            <input
              value={newTerm}
              onChange={(e) => setNewTerm(e.target.value)}
              minLength={2}
              maxLength={100}
              required
              placeholder="Word or phrase to block"
              className="min-w-56 flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm"
            />
            <select
              value={newTermType}
              onChange={(e) => setNewTermType(e.target.value as typeof newTermType)}
              className="rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="phrase">Phrase contains</option>
              <option value="word">Exact word</option>
            </select>
            <button className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
              Add protection
            </button>
          </form>
          <div className="mt-5 divide-y divide-border rounded-xl border border-border">
            {termsQuery.data?.map((term) => (
              <div key={term.id} className="flex items-center gap-3 p-4">
                <div className="flex-1">
                  <p className="font-medium">{term.term}</p>
                  <p className="text-xs text-muted-foreground">
                    {term.match_type === "word" ? "Exact word" : "Phrase contains"}
                  </p>
                </div>
                <button
                  onClick={async () => {
                    try {
                      await setProtectedTermActive(term.id, !term.active);
                      queryClient.invalidateQueries({ queryKey: ["admin", "protected-terms"] });
                    } catch {
                      toast.error("Couldn't update protection");
                    }
                  }}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold ${term.active ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "bg-muted text-muted-foreground"}`}
                >
                  {term.active ? "Active" : "Paused"}
                </button>
                <button
                  title="Delete rule"
                  onClick={async () => {
                    if (!window.confirm(`Delete the protection for “${term.term}”?`)) return;
                    try {
                      await deleteProtectedTerm(term.id);
                      queryClient.invalidateQueries({ queryKey: ["admin", "protected-terms"] });
                    } catch {
                      toast.error("Couldn't delete protection");
                    }
                  }}
                  className="rounded-md p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {section === "news" && newsOn && user && <AdminNews userId={user.id} />}
      {section === "businesses" && businessesOn && user && <AdminBusinesses userId={user.id} />}
      {section === "ads" && businessesOn && user && <AdminAds userId={user.id} />}

      {section === "updates" && announcementsOn && user && <AdminAnnouncements userId={user.id} />}

      {section === "updates" && (
        <section className="mt-8 max-w-2xl">
          <h2 className="text-lg font-semibold">Notification bell message</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Send a short announcement to every active RevMate account. It appears in the in-app
            notification bell; no email, text message, or push notification is sent.
          </p>
          <form
            onSubmit={publishAppUpdate}
            className="mt-5 space-y-4 rounded-xl border border-border bg-card p-5"
          >
            <label className="block">
              <span className="text-sm font-medium">Update message</span>
              <textarea
                value={updateMessage}
                onChange={(e) => setUpdateMessage(e.target.value)}
                minLength={4}
                maxLength={500}
                required
                rows={4}
                placeholder="Tell members what is new…"
                className="mt-1.5 w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
              <span className="mt-1 block text-right text-xs text-muted-foreground">
                {updateMessage.length}/500
              </span>
            </label>
            <label className="block">
              <span className="text-sm font-medium">Open this page when tapped</span>
              <input
                value={updateUrl}
                onChange={(e) => setUpdateUrl(e.target.value)}
                required
                pattern="^/(?!/).*$"
                placeholder="/"
                className="mt-1.5 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
              <span className="mt-1 block text-xs text-muted-foreground">
                Use an internal RevMate path, for example /groups or /garage.
              </span>
            </label>
            <button
              type="submit"
              disabled={sendingUpdate || updateMessage.trim().length < 4}
              className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50"
            >
              <Megaphone className="size-4" />
              {sendingUpdate ? "Sending…" : "Send app update"}
            </button>
          </form>
        </section>
      )}

      {section === "cars" && (
        <section className="mt-6">
          <h2 className="text-lg font-semibold">Car pages</h2>
          {carsQuery.isLoading && (
            <p className="mt-5 text-sm text-muted-foreground">Loading cars…</p>
          )}
          <ul className="mt-5 divide-y divide-border rounded-xl border border-border">
            {carsQuery.data?.map((car) => (
              <li key={car.id} className="flex items-center justify-between gap-4 p-4">
                <div>
                  <Link {...carPath(car)} className="font-medium hover:underline">
                    {carLabel(car)}
                  </Link>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {yearRange(car)} · {car.body_type ?? "—"}
                  </p>
                </div>
                <button
                  onClick={async () => {
                    try {
                      await setCarStatus(
                        car.id,
                        car.status === "verified" ? "unverified" : "verified",
                      );
                      queryClient.invalidateQueries({ queryKey: ["cars"] });
                    } catch (err) {
                      toast.error(err instanceof Error ? err.message : "Couldn't update car");
                    }
                  }}
                  className="rounded-md border border-input px-3 py-1.5 text-xs font-medium hover:bg-accent"
                >
                  {car.status === "verified" ? "Mark unverified" : "Mark verified"}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
