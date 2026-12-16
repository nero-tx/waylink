"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  User,
  Bell,
  Heart,
  BookMarked,
  LogOut,
  ChevronRight,
  Menu,
  X,
  Home,
  Loader,
  Headset,
  LucideIcon,
  Briefcase,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/components/providers/AuthProvider";
import { useAuthStore } from "@/stores/auth.store";

type NavChild = {
  label: string;
  href: string;
  icon: LucideIcon;
  accent: string;
};

type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  accent: string;
  /** Extra sub links, rendered only for providers. */
  providerChildren?: NavChild[];
};

const SUPPORT_HREF = "/account/support";
const PROVIDER_SUPPORT_HREF = "/account/support/provider";

const NAV_ITEMS: NavItem[] = [
  { label: "Profile", href: "/account", icon: User, accent: "#00C9A7" },
  {
    label: "Notifications",
    href: "/account/notifications",
    icon: Bell,
    accent: "#FF6B35",
  },
  {
    label: "My Bookings",
    href: "/account/bookings",
    icon: BookMarked,
    accent: "#845EF7",
  },
  {
    label: "Wishlist",
    href: "/account/wish-list",
    icon: Heart,
    accent: "#ef4444",
  },
  {
    // Parent page for ALL roles
    label: "Support Center",
    href: "/account/support",
    icon: Headset,
    accent: "#8B5CF6",
    // Only providers get this extra sub link
    providerChildren: [
      {
        label: "Provider Tickets",
        href: PROVIDER_SUPPORT_HREF,
        icon: Briefcase,
        accent: "#F59E0B",
      },
    ],
  },
  { label: "Explore Page", href: "/", icon: Home, accent: "#3B82F6" },
];

const EXACT_HREFS = new Set(["/", "/account"]);

function matches(href: string, pathname: string, childHrefs: string[] = []) {
  if (EXACT_HREFS.has(href)) return pathname === href;
  const inside = pathname === href || pathname.startsWith(`${href}/`);
  return inside && !childHrefs.some((c) => pathname.startsWith(c));
}

const linkClass = (active: boolean) =>
  cn(
    "group flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-all duration-200",
    active
      ? "text-foreground"
      : "text-muted-foreground hover:text-foreground hover:bg-accent/60",
  );

const activeStyle = (active: boolean, accent: string) =>
  active ? { background: `${accent}14`, color: accent } : undefined;

function ItemBody({
  item,
  active,
}: {
  item: Pick<NavItem, "label" | "icon" | "accent">;
  active: boolean;
}) {
  const Icon = item.icon;
  return (
    <>
      <span
        className={cn(
          "shrink-0 w-0.5 h-5 rounded-full transition-all duration-200",
          active ? "opacity-100" : "opacity-0",
        )}
        style={{ background: item.accent }}
      />
      <span
        className="w-8 h-8 flex items-center justify-center rounded-xl shrink-0 transition-all duration-200"
        style={
          active ? { background: `${item.accent}20`, color: item.accent } : {}
        }
      >
        <Icon className="w-4 h-4" />
      </span>
      <span className="flex-1 text-left">{item.label}</span>
      {active && (
        <ChevronRight
          className="w-3.5 h-3.5 shrink-0"
          style={{ color: item.accent }}
        />
      )}
    </>
  );
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const role = useAuthStore((s) => s.user?.role);
  const isProvider = role === "provider";

  return (
    <div className="flex flex-col h-full">
      <div className="px-5 py-2.25 border-b">
        <Link
          href="/account"
          className="w-full flex items-center transition select-none"
        >
          <Image
            src="/icons/logo-alt.svg"
            alt="waylink-icon"
            width={50}
            height={50}
          />
          <div className="space-x-1 ml-1.5 font-bold text-2xl">
            <span className="text-blue-20">WAY</span>
            <span className="text-orange-1">LINK</span>
          </div>
        </Link>
      </div>

      <nav className="flex-1 px-3 py-4 flex flex-col gap-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const subLinks = isProvider ? (item.providerChildren ?? []) : [];
          const active = matches(
            item.href,
            pathname,
            item.providerChildren?.map((c) => c.href),
          );

          return (
            <div key={item.href} className="flex flex-col gap-1">
              <Link
                href={item.href}
                onClick={onNavigate}
                className={linkClass(active)}
                style={activeStyle(active, item.accent)}
              >
                <ItemBody item={item} active={active} />
              </Link>

              {subLinks.length > 0 && (
                <div className="ml-6 pl-3 border-l flex flex-col gap-1">
                  {subLinks.map((child) => {
                    const childActive = matches(child.href, pathname);
                    const Icon = child.icon;
                    return (
                      <Link
                        key={child.href}
                        href={child.href}
                        onClick={onNavigate}
                        className={linkClass(childActive)}
                        style={activeStyle(childActive, child.accent)}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="flex-1">{child.label}</span>
                        {childActive && (
                          <ChevronRight
                            className="w-3.5 h-3.5 shrink-0"
                            style={{ color: child.accent }}
                          />
                        )}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>
    </div>
  );
}

export default function UserLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { logout } = useAuth();
  const user = useAuthStore((s) => s.user);
  const isProvider = user?.role === "provider";
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (user && !isProvider && pathname.startsWith(PROVIDER_SUPPORT_HREF)) {
      router.replace(SUPPORT_HREF);
    }
  }, [user, isProvider, pathname, router]);

  const handleLogout = () => {
    startTransition(async () => {
      await logout();
    });
  };

  const supportItem = NAV_ITEMS.find((n) => n.href === SUPPORT_HREF)!;
  const providerChildren = isProvider
    ? (supportItem.providerChildren ?? [])
    : [];
  const childHrefs = supportItem.providerChildren?.map((c) => c.href) ?? [];

  const currentChild = providerChildren.find((c) => matches(c.href, pathname));
  const currentPage = NAV_ITEMS.find((n) =>
    matches(n.href, pathname, n.href === SUPPORT_HREF ? childHrefs : []),
  );

  const isDynamicSupport =
    pathname.startsWith(`${SUPPORT_HREF}/`) &&
    !pathname.startsWith(`${SUPPORT_HREF}/provider`) &&
    !currentChild &&
    /^\/account\/support\/[^/]+$/.test(pathname);

  const isSupportArea = pathname.startsWith(SUPPORT_HREF);
  const currentAccent =
    currentChild?.accent ?? currentPage?.accent ?? supportItem.accent;
  const currentLabel =
    currentChild?.label ?? currentPage?.label ?? supportItem.label;

  // Breadcrumb tail for support sub pages
  const supportCrumb = isDynamicSupport
    ? "Ticket Discussion"
    : currentChild?.label;

  return (
    <div className="min-h-screen font-sans flex">
      <AlertDialog open={logoutOpen} onOpenChange={setLogoutOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm logout</AlertDialogTitle>
            <AlertDialogDescription>
              You’ll be logged out of your account. You can sign in again
              anytime.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleLogout} disabled={isPending}>
              {isPending ? (
                <span className="flex items-center gap-2">
                  <Loader className="h-4 w-4 animate-spin" />
                  Logging out...
                </span>
              ) : (
                "Continue"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <aside className="hidden lg:flex flex-col w-64 shrink-0 border-r border-border/70 bg-card/60 backdrop-blur-xl sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      <AnimatePresence>
        {drawerOpen && (
          <>
            <motion.div
              key="backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setDrawerOpen(false)}
              className="lg:hidden fixed inset-0 z-40 bg-black/50 backdrop-blur-sm"
            />

            <motion.aside
              key="drawer"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              className="lg:hidden fixed left-0 top-0 bottom-0 z-50 w-72 bg-card border-r border-border shadow-2xl"
            >
              <button
                onClick={() => setDrawerOpen(false)}
                className="absolute top-4 right-4 p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-accent transition-all cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <SidebarContent onNavigate={() => setDrawerOpen(false)} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 border-b border-border/80 bg-background/80 backdrop-blur-lg">
          <div className="p-3.5 px-4 md:px-6 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-accent transition-all cursor-pointer lg:hidden"
              >
                <Menu className="w-4.5 h-4.5" />
              </button>

              {isSupportArea && supportCrumb ? (
                <div className="flex items-center gap-2">
                  <Link
                    href={SUPPORT_HREF}
                    className="flex items-center gap-1.5 text-xs sm:text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <div
                      className="w-2 h-2 rounded-full"
                      style={{ background: currentAccent }}
                    />
                    <span>Support Center</span>
                  </Link>
                  <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/50 shrink-0" />
                  <span className="text-xs sm:text-sm font-semibold text-foreground tracking-tight truncate max-w-48 sm:max-w-xs">
                    {supportCrumb}
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <div
                    className="w-2 h-2 rounded-full"
                    style={{ background: currentAccent }}
                  />
                  <span className="text-sm font-semibold text-foreground tracking-tight">
                    {currentLabel}
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <ThemeToggle />
              <Button
                variant="outline"
                size="icon"
                onClick={() => setLogoutOpen(true)}
              >
                <LogOut size={18} />
              </Button>
            </div>
          </div>
        </header>

        <main
          className={cn(
            "flex-1 min-h-0 flex flex-col",
            isDynamicSupport ? "overflow-hidden" : "overflow-y-auto",
          )}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
