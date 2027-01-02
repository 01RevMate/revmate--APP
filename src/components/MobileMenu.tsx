import { ArrowLeftRight, ChevronRight } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { displayUsernameWithoutAt } from "@/lib/usernames";
import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { BATTLES_ENABLED } from "@/lib/features";
import { useLaunchKitFeature } from "@/lib/launch";
import { FeedbackDialog } from "@/components/FeedbackDialog";
import { useMoneySettings } from "@/lib/money";
import { useShopCount } from "@/lib/shops";
import { useStoreOpen } from "@/lib/store";
import { ShopNavLink } from "@/components/ShopNavLink";
import {
  Menu,
  Home,
  Stethoscope,
  BookOpen,
  Car,
  Users,
  Settings,
  UserPlus,
  ShieldCheck,
  Trophy,
  CalendarDays,
  Clapperboard,
  Wrench,
  Download,
  MessageSquareHeart,
  Gem,
  Building,
  Building2,
  ShoppingCart,
  Package,
} from "lucide-react";
import { isAppInstalled } from "@/lib/pwaInstall";
import { openInstallPrompt } from "@/components/InstallAppPrompt";
import { useAuth } from "@/hooks/useAuth";
import { useAuthModal } from "@/hooks/useAuthModal";
import { useProfile } from "@/hooks/useProfile";
import { useBusinessAccount } from "@/hooks/useBusinessAccount";
import { CountBadge } from "@/components/CountBadge";
import { CommunityChargerMark } from "@/components/CommunityChargerMark";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

const item =
  "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-foreground/80 transition-colors hover:bg-accent hover:text-foreground";

function MenuLink({
  to,
  icon: Icon,
  label,
  requireAuth,
  onNavigate,
  badge = 0,
}: {
  to: string;
  icon: typeof Home;
  label: string;
  requireAuth?: boolean;
  onNavigate: () => void;
  badge?: number;
}) {
  const { user } = useAuth();
  const { open: openAuthModal } = useAuthModal();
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
        onNavigate();
      }}
      className={item}
      activeProps={{ className: `${item} bg-accent text-foreground` }}
    >
      <Icon className="size-5 shrink-0" />
      {label}
      <CountBadge count={badge} className="ml-auto" />
    </Link>
  );
}

function MenuSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
      </p>
      <div className="space-y-0.5">{children}</div>
    </div>
  );
}

// Everything the desktop Sidebar links to, but for mobile — the bottom nav
// only has room for Home/Garage/Messages plus the compose button, so the
// rest lives behind this hamburger next to the logo.
export function MobileMenu() {
  const feedbackOn = useLaunchKitFeature();
  const money = useMoneySettings();
  const shopCount = useShopCount();
  const storeOpen = useStoreOpen();
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [open, setOpen] = useState(false);
  const [showInstall, setShowInstall] = useState(false);
  useEffect(() => {
    setShowInstall(!isAppInstalled());
  }, [open]);
  const { isAdmin, data: profile } = useProfile();
  const { user } = useAuth();
  const businessAccount = useBusinessAccount();

  function close() {
    setOpen(false);
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          aria-label="Open menu"
          className="tap-44 relative flex size-9 shrink-0 items-center justify-center rounded-md text-foreground hover:bg-accent md:hidden"
        >
          <Menu className="size-5" />
        </button>
      </SheetTrigger>
      <SheetContent side="left" className="w-72 overflow-y-auto">
        <SheetHeader className="sr-only">
          <SheetTitle>Menu</SheetTitle>
        </SheetHeader>
        {/* Home, Buy & Sell, Garage and Messages are in the bottom bar, so
            they're not repeated here. Grouped so it reads at a glance. */}
        <div className="menu-stagger mt-2 space-y-5">
          {user && profile?.username ? (
            <Link
              to="/u/$username"
              params={{ username: profile.username }}
              onClick={close}
              className="flex items-center gap-3 rounded-2xl bg-muted/60 p-3 active:scale-[0.99]"
            >
              <Avatar
                photoUrl={profile.avatar_url}
                fallback={profile.username}
                className="size-12"
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">
                  @{displayUsernameWithoutAt(profile.username)}
                </span>
                <span className="block text-xs text-muted-foreground">See your profile</span>
              </span>
              <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
            </Link>
          ) : (
            <Link
              to="/signup"
              onClick={close}
              className="flex min-h-12 items-center justify-center rounded-2xl bg-primary font-bold text-primary-foreground"
            >
              Join RevMate free
            </Link>
          )}

          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ["/swaps", ArrowLeftRight, "Car swaps", "bg-violet-500"],
                ["/meets", CalendarDays, "Meets", "bg-emerald-500"],
                ["/essentials", Wrench, "Essentials", "bg-sky-500"],
                ["/groups", Users, "Groups", "bg-orange-500"],
              ] as const
            ).map(([to, Icon, label, tone]) => (
              <Link
                key={to}
                to={to}
                onClick={close}
                className="flex flex-col gap-2 rounded-2xl border border-border p-3 transition-transform active:scale-95"
              >
                <span
                  className={`flex size-9 items-center justify-center rounded-xl text-white ${tone}`}
                >
                  <Icon className="size-5" />
                </span>
                <span className="text-sm font-semibold">{label}</span>
              </Link>
            ))}
          </div>

          <MenuSection title="Explore">
            <MenuLink to="/revs" icon={Clapperboard} label="Revs" onNavigate={close} />
            <MenuLink to="/ask" icon={Stethoscope} label="Ask for help" onNavigate={close} />
            <MenuLink to="/cars" icon={Car} label="Car specs & faults" onNavigate={close} />
            <MenuLink to="/tech" icon={BookOpen} label="Tech & resources" onNavigate={close} />
            <MenuLink
              to="/businesses"
              icon={Building2}
              label="Find a business"
              onNavigate={close}
            />
            <MenuLink
              to="/ev-chargers/community"
              icon={CommunityChargerMark as unknown as typeof Home}
              label="Lendawatt"
              onNavigate={close}
            />
            {BATTLES_ENABLED && (
              <MenuLink to="/battles" icon={Trophy} label="Top cars" onNavigate={close} />
            )}
            <ShopNavLink
              className={item}
              activeClassName={`${item} bg-accent text-foreground`}
              showExternalIcon
              onNavigate={close}
            />
            {storeOpen && (
              <MenuLink to="/store" icon={ShoppingCart} label="RevMate Store" onNavigate={close} />
            )}
            {(shopCount ?? 0) > 0 && (
              <MenuLink to="/shops" icon={Building2} label="Shops" onNavigate={close} />
            )}
          </MenuSection>

          <MenuSection title="You">
            <MenuLink
              to="/deals"
              icon={ArrowLeftRight}
              label="My swaps"
              requireAuth
              onNavigate={close}
            />
            {storeOpen && (
              <MenuLink
                to="/orders"
                icon={Package}
                label="My orders"
                requireAuth
                onNavigate={close}
              />
            )}
            {businessAccount.enabled && (
              <MenuLink
                to="/businesses/manage"
                icon={Building}
                label="My business"
                onNavigate={close}
              />
            )}
            <MenuLink
              to="/invite"
              icon={UserPlus}
              label="Invite friends"
              requireAuth
              onNavigate={close}
            />
            {money?.payments_enabled && (
              <MenuLink to="/plus" icon={Gem} label="RevMate Plus" onNavigate={close} />
            )}
            <MenuLink
              to="/settings"
              icon={Settings}
              label="Settings"
              requireAuth
              onNavigate={close}
            />
          </MenuSection>

          <div className="space-y-0.5 border-t border-border pt-3">
            {showInstall && (
              <button
                type="button"
                className={`${item} w-full`}
                onClick={() => {
                  close();
                  openInstallPrompt();
                }}
              >
                <Download className="size-5 shrink-0" />
                Install the app
              </button>
            )}
            {feedbackOn && (
              <button
                type="button"
                className={`${item} w-full`}
                onClick={() => {
                  close();
                  setFeedbackOpen(true);
                }}
              >
                <MessageSquareHeart className="size-5 shrink-0" />
                Send feedback
              </button>
            )}
            {isAdmin && (
              <MenuLink to="/admin" icon={ShieldCheck} label="Admin" onNavigate={close} />
            )}
          </div>
        </div>
      </SheetContent>
      <FeedbackDialog open={feedbackOpen} onOpenChange={setFeedbackOpen} />
    </Sheet>
  );
}
