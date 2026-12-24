import { isInvitePath } from "@/lib/invitePages";
import { COMMUNITY_WRITE_URL } from "@/lib/communityHome";
import { useEffect, useRef, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { Home, Warehouse, MessageCircle, Plus, Store } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useAuthModal } from "@/hooks/useAuthModal";
import { useHideOnScroll } from "@/hooks/useHideOnScroll";
import { CreatePostModal } from "@/components/CreatePostModal";
import { CountBadge } from "@/components/CountBadge";
import { useUnreadMessages, useUnreadMessagesSync } from "@/hooks/useUnreadMessages";

const item =
  "flex flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-medium text-muted-foreground transition-colors hover:text-foreground";
const activeItem = "text-primary";

function NavItem({
  to,
  icon: Icon,
  label,
  exact,
  requireAuth,
  badge = 0,
}: {
  to: string;
  icon: typeof Home;
  label: string;
  exact?: boolean;
  requireAuth?: boolean;
  badge?: number;
}) {
  const { user } = useAuth();
  const { open: openAuthModal } = useAuthModal();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const linkProps = exact ? { activeOptions: { exact: true } } : {};
  const blocked = requireAuth && !user;
  return (
    <Link
      to={to}
      onClick={(e) => {
        if (blocked) {
          e.preventDefault();
          openAuthModal(`Create a free account to use ${label}.`);
          return;
        }
        if (to === "/" && pathname === "/") {
          e.preventDefault();
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      }}
      className={item}
      activeProps={{ className: `${item} ${activeItem}` }}
      {...linkProps}
    >
      <span className="relative">
        <Icon className="size-5 shrink-0" />
        <CountBadge count={badge} className="absolute -right-2.5 -top-2" />
      </span>
      {label}
    </Link>
  );
}

// A raised circular compose button breaking the row, inset above the bar —
// the same mechanic as the Wooble reference app's center FAB. It lives in
// its own fixed-width grid column (not a flex-1 column shared with a label)
// so it never overlaps a nav item's text regardless of how the other
// columns are split.
function ComposeButton() {
  const { user } = useAuth();
  const { open: openAuthModal } = useAuthModal();
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <div className="relative flex w-[62px] shrink-0 items-center justify-center">
      <button
        onClick={() =>
          user
            ? setModalOpen(true)
            : openAuthModal("Create a free account to post to the feed.", COMMUNITY_WRITE_URL)
        }
        aria-label="New post"
        className="absolute -top-2 flex size-12 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-transform hover:scale-105"
      >
        <Plus className="size-7" />
      </button>
      {user && <CreatePostModal open={modalOpen} onOpenChange={setModalOpen} />}
    </div>
  );
}

// Destinations share the available width around the compose button;
// everything else (Cars, Settings, Groups) lives behind the
// hamburger menu next to the logo instead. Garage/Messages intercept the
// click and open the sign-in prompt instead of navigating when logged out.
/**
 * Publishes how much of the screen bottom the tab bar covers right now as
 * `--bottom-nav-offset` on <html> (0px when it's slid away, not shown on
 * desktop, or not rendered), so page-level bottom bars can sit above it.
 */
function useBottomNavOffset(nav: React.RefObject<HTMLElement | null>, hidden: boolean) {
  useEffect(() => {
    const root = document.documentElement;
    const update = () => {
      const el = nav.current;
      root.style.setProperty("--bottom-nav-offset", `${el && !hidden ? el.offsetHeight : 0}px`);
    };
    update();
    const observer = new ResizeObserver(update);
    if (nav.current) observer.observe(nav.current);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
      root.style.setProperty("--bottom-nav-offset", "0px");
    };
  });
}

export function BottomNav() {
  const hidden = useHideOnScroll();
  const navRef = useRef<HTMLElement>(null);
  useUnreadMessagesSync();
  const unread = useUnreadMessages();
  const { user } = useAuth();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const shown = !(!user && isInvitePath(pathname));
  useBottomNavOffset(navRef, hidden || !shown);
  // Guests on an invite link see just the invite (src/lib/invitePages.ts).
  if (!shown) return null;

  return (
    <nav
      ref={navRef}
      className={`fixed inset-x-0 bottom-0 z-40 flex border-t border-border bg-card/95 backdrop-blur transition-transform duration-300 ease-out supports-[backdrop-filter]:bg-card/80 md:hidden md:translate-y-0 ${
        hidden ? "translate-y-full" : "translate-y-0"
      }`}
      style={{ paddingBottom: "max(env(safe-area-inset-bottom), 0.5rem)" }}
    >
      <div className="flex flex-1">
        <NavItem to="/" icon={Home} label="Home" exact />
        <NavItem to="/marketplace" icon={Store} label="Buy & Sell" />
      </div>
      <ComposeButton />
      <div className="flex flex-1">
        <NavItem to="/garage" icon={Warehouse} label="Garage" requireAuth />
        <NavItem to="/messages" icon={MessageCircle} label="Messages" requireAuth badge={unread} />
      </div>
    </nav>
  );
}
