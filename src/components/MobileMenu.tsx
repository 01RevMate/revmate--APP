import { ArrowLeftRight } from "lucide-react";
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
  Car,
  Users,
  Warehouse,
  MessageCircle,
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
  Store,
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
import { useUnreadMessages } from "@/hooks/useUnreadMessages";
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
  const { isAdmin } = useProfile();
  const businessAccount = useBusinessAccount();
  const unread = useUnreadMessages();

  function close() {
    setOpen(false);
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          aria-label={unread > 0 ? `Open menu, ${unread} unread messages` : "Open menu"}
          className="relative flex size-9 shrink-0 items-center justify-center rounded-md text-foreground hover:bg-accent md:hidden"
        >
          <Menu className="size-5" />
          <CountBadge count={unread} className="absolute -right-1 -top-1" />
        </button>
      </SheetTrigger>
      <SheetContent side="left" className="w-72 overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Menu</SheetTitle>
        </SheetHeader>
        <nav className="mt-4 space-y-1">
          <MenuLink to="/" icon={Home} label="Home" onNavigate={close} />
          <MenuLink to="/cars" icon={Car} label="Browse Cars" onNavigate={close} />
          <MenuLink to="/essentials" icon={Wrench} label="Essentials" onNavigate={close} />
          <MenuLink to="/marketplace" icon={Store} label="Buy & Sell" onNavigate={close} />
          <MenuLink to="/swaps" icon={ArrowLeftRight} label="Car swaps" onNavigate={close} />
          <MenuLink to="/businesses" icon={Building2} label="Find a business" onNavigate={close} />
          <ShopNavLink
            className={item}
            activeClassName={`${item} bg-accent text-foreground`}
            showExternalIcon
            onNavigate={close}
          />
          <MenuLink
            to="/deals"
            icon={ArrowLeftRight}
            label="My swaps"
            requireAuth
            onNavigate={close}
          />
          {storeOpen && (
            <MenuLink to="/store" icon={ShoppingCart} label="RevMate Store" onNavigate={close} />
          )}
          {storeOpen && (
            <MenuLink
              to="/orders"
              icon={Package}
              label="My orders"
              requireAuth
              onNavigate={close}
            />
          )}
          {(shopCount ?? 0) > 0 && (
            <MenuLink to="/shops" icon={Building2} label="Shops" onNavigate={close} />
          )}
          <MenuLink
            to="/ev-chargers/community"
            icon={CommunityChargerMark as unknown as typeof Home}
            label="Lendawatt"
            onNavigate={close}
          />
          <MenuLink to="/meets" icon={CalendarDays} label="Meets & Events" onNavigate={close} />
          {BATTLES_ENABLED && (
            <MenuLink to="/battles" icon={Trophy} label="Top cars" onNavigate={close} />
          )}
          {<MenuLink to="/revs" icon={Clapperboard} label="Revs" onNavigate={close} />}
          <MenuLink to="/groups" icon={Users} label="Groups" requireAuth onNavigate={close} />
          <MenuLink to="/ask" icon={Stethoscope} label="Ask for help" onNavigate={close} />
          <MenuLink
            to="/garage"
            icon={Warehouse}
            label="My Garage"
            requireAuth
            onNavigate={close}
          />
          <MenuLink
            to="/messages"
            icon={MessageCircle}
            label="Messages"
            requireAuth
            onNavigate={close}
            badge={unread}
          />
          <MenuLink
            to="/invite"
            icon={UserPlus}
            label="Invite friends"
            requireAuth
            onNavigate={close}
          />
          <MenuLink
            to="/settings"
            icon={Settings}
            label="Settings"
            requireAuth
            onNavigate={close}
          />
          {businessAccount.enabled && (
            <MenuLink
              to="/businesses/manage"
              icon={Building}
              label="My business"
              onNavigate={close}
            />
          )}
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
          {money?.payments_enabled && (
            <MenuLink to="/plus" icon={Gem} label="RevMate Plus" onNavigate={close} />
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
          {isAdmin && <MenuLink to="/admin" icon={ShieldCheck} label="Admin" onNavigate={close} />}
        </nav>
      </SheetContent>
      <FeedbackDialog open={feedbackOpen} onOpenChange={setFeedbackOpen} />
    </Sheet>
  );
}
