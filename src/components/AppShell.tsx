"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Globe,
  AtSign,
  CreditCard,
  CalendarClock,
  KeyRound,
  Server,
  ShieldCheck,
  FileText,
  Sun,
  Moon,
  Search,
  LogOut,
  Menu,
  X,
  RefreshCw,
} from "lucide-react";
import { useTheme } from "./ThemeProvider";
import { useItData } from "./ItDataContext";
import { CommandSearch } from "./CommandSearch";
import { collectUpcomingRenewals } from "@/lib/renewals";

interface NavGroup {
  index: string;
  label: string;
  items: {
    href: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    countKey?:
      | "renewals"
      | "websites"
      | "domains"
      | "services"
      | "vault"
      | "servers"
      | "certificates"
      | "notes";
  }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    index: "01",
    label: "Workspace",
    items: [
      { href: "/", label: "Overview", icon: LayoutDashboard },
      {
        href: "/renewals",
        label: "Upcoming Payments",
        icon: CalendarClock,
        countKey: "renewals",
      },
    ],
  },
  {
    index: "02",
    label: "Infrastructure",
    items: [
      {
        href: "/websites",
        label: "Websites & Hosting",
        icon: Globe,
        countKey: "websites",
      },
      {
        href: "/domains",
        label: "Domains & DNS",
        icon: AtSign,
        countKey: "domains",
      },
      {
        href: "/services",
        label: "Services & Plans",
        icon: CreditCard,
        countKey: "services",
      },
      {
        href: "/servers",
        label: "Servers & VPS",
        icon: Server,
        countKey: "servers",
      },
    ],
  },
  {
    index: "03",
    label: "Security & Ops",
    items: [
      {
        href: "/vault",
        label: "Password Vault",
        icon: KeyRound,
        countKey: "vault",
      },
      {
        href: "/certificates",
        label: "SSL & API Keys",
        icon: ShieldCheck,
        countKey: "certificates",
      },
      {
        href: "/notes",
        label: "IT Notes & Runbooks",
        icon: FileText,
        countKey: "notes",
      },
    ],
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();
  const { user, isCloud, data, dataLoading, refreshData, signOut } = useItData();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const urgentCount = collectUpcomingRenewals(data).filter(
    (r) => r.daysUntil <= 30
  ).length;

  const counts = {
    renewals: urgentCount,
    websites: data.websites.length,
    domains: data.domains.length,
    services: data.services.length,
    vault: data.credentials.length,
    servers: data.servers.length,
    certificates: data.sslKeys.length,
    notes: data.notes.length,
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const SidebarContent = (
    <div className="flex flex-col h-full">
      {/* Hardware Instrument Header */}
      <div className="flex items-center justify-between px-4 h-14 border-b border-[#D5D2C9] dark:border-[#2B2D32]">
        <Link
          href="/"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-2.5"
        >
          <span className="w-2.5 h-2.5 rounded-full bg-[#E85D04] dark:bg-[#FF6B1A]" />
          <span className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#181816] dark:text-[#ECEBE6]">
            Aition IT Hub
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded text-[#6C6960] hover:bg-[#EAE8E2] dark:hover:bg-[#222428]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Grouped Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="px-2.5 mb-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#6C6960] dark:text-[#8E8D86]">
              {group.index} / {group.label}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                const badgeVal = item.countKey ? counts[item.countKey] : 0;
                const isUrgent = item.countKey === "renewals" && badgeVal > 0;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center justify-between px-2.5 py-2 rounded-md text-[13.5px] font-medium transition-colors ${
                      active
                        ? "bg-[#181816] text-[#FAF9F6] dark:bg-[#ECEBE6] dark:text-[#111214]"
                        : "text-[#4A4842] dark:text-[#B5B4AC] hover:bg-[#EAE8E2] dark:hover:bg-[#222428] hover:text-[#181816] dark:hover:text-[#ECEBE6]"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4 shrink-0 opacity-80" />
                      {item.label}
                    </span>
                    {badgeVal > 0 && (
                      <span
                        className={`font-mono text-[11px] tabular-nums px-1.5 py-0.2 rounded ${
                          active
                            ? "bg-[#E85D04] text-white dark:bg-[#E85D04] dark:text-white"
                            : isUrgent
                            ? "bg-[#E85D04] text-white"
                            : "text-[#6C6960] dark:text-[#8E8D86]"
                        }`}
                      >
                        {badgeVal}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer / Environment & Profile */}
      <div className="p-3 border-t border-[#D5D2C9] dark:border-[#2B2D32] space-y-2.5">
        <div className="flex items-center justify-between px-2.5 py-1.5 rounded-md border border-[#D5D2C9] dark:border-[#2B2D32] bg-[#F3F2EE] dark:bg-[#111214] font-mono text-[10px] uppercase tracking-wider">
          <span className="flex items-center gap-1.5 text-[#6C6960] dark:text-[#8E8D86]">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                isCloud ? "bg-[#2D6A4F] dark:bg-[#40916C]" : "bg-[#E85D04]"
              }`}
            />
            {isCloud ? "AWS Amplify Cloud" : "Local Preview"}
          </span>
          <span className="text-[#8E8D86]">ap-se-2</span>
        </div>

        <div className="flex items-center justify-between gap-2 px-2 py-1">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#181816] dark:text-[#ECEBE6] truncate">
              {user?.name || "Owner"}
            </p>
            <p className="font-mono text-[11px] text-[#6C6960] dark:text-[#8E8D86] truncate">
              {user?.email || ""}
            </p>
          </div>
          <button
            type="button"
            onClick={signOut}
            title="Sign out"
            className="p-1.5 rounded-md text-[#6C6960] hover:text-[#C1121F] dark:hover:text-[#FF6B6B] hover:bg-[#EAE8E2] dark:hover:bg-[#222428] transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F3F2EE] dark:bg-[#111214] text-[#181816] dark:text-[#ECEBE6]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-[256px] lg:flex-col lg:fixed lg:inset-y-0 border-r border-[#D5D2C9] dark:border-[#2B2D32] bg-[#FAF9F6] dark:bg-[#18191C] z-30">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden bg-black/50"
          onClick={() => setMobileOpen(false)}
        >
          <aside
            className="w-[256px] h-full bg-[#FAF9F6] dark:bg-[#18191C] border-r border-[#D5D2C9] dark:border-[#2B2D32]"
            onClick={(e) => e.stopPropagation()}
          >
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col lg:pl-[256px] min-w-0">
        <header className="sticky top-0 z-20 h-14 flex items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 border-b border-[#D5D2C9] dark:border-[#2B2D32] bg-[#FAF9F6]/95 dark:bg-[#18191C]/95 backdrop-blur-sm">
          <div className="flex items-center gap-3 flex-1">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-1.5 rounded-md border border-[#D5D2C9] dark:border-[#2B2D32] text-[#6C6960] dark:text-[#8E8D86]"
            >
              <Menu className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex items-center justify-between gap-3 w-full max-w-md px-3 py-1.5 rounded-md border border-[#D5D2C9] dark:border-[#2B2D32] bg-[#F3F2EE] dark:bg-[#111214] text-[#6C6960] dark:text-[#8E8D86] hover:border-[#8E8D86] text-xs transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  Search websites, domains, services, vault...
                </span>
              </span>
              <kbd className="hidden sm:inline-flex font-mono text-[10px] px-1.5 py-0.5 rounded border border-[#D5D2C9] dark:border-[#2B2D32] bg-[#FAF9F6] dark:bg-[#18191C]">
                CTRL K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => refreshData()}
              disabled={dataLoading}
              title="Refresh data"
              className="p-1.5 rounded-md border border-[#D5D2C9] dark:border-[#2B2D32] bg-[#F3F2EE] dark:bg-[#111214] text-[#6C6960] dark:text-[#8E8D86] hover:text-[#181816] dark:hover:text-[#ECEBE6] transition-colors cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${dataLoading ? "animate-spin" : ""}`}
              />
            </button>

            {/* Tactile Mechanical Light / Dark Switch */}
            <div className="flex items-center p-0.5 rounded-md border border-[#D5D2C9] dark:border-[#2B2D32] bg-[#F3F2EE] dark:bg-[#111214]">
              <button
                type="button"
                onClick={() => setTheme("light")}
                title="Light mode"
                className={`p-1.5 rounded transition-colors cursor-pointer ${
                  theme === "light"
                    ? "bg-[#FAF9F6] text-[#E85D04] border border-[#D5D2C9]"
                    : "text-[#8E8D86] hover:text-[#ECEBE6]"
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setTheme("dark")}
                title="Dark mode"
                className={`p-1.5 rounded transition-colors cursor-pointer ${
                  theme === "dark"
                    ? "bg-[#222428] text-[#FF6B1A] border border-[#2B2D32]"
                    : "text-[#6C6960] hover:text-[#181816]"
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-7 lg:p-8 max-w-[1360px] w-full mx-auto">
          {children}
        </main>
      </div>

      <CommandSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
