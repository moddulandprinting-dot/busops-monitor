"use client";

import {
  BarChart3,
  BusFront,
  CalendarDays,
  ChevronRight,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { Avatar } from "@/components/ui/avatar";
import { ROLE_LABELS, type Role } from "@/lib/constants";
import { cn, initials } from "@/lib/utils";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/weekly", label: "Weekly Board", icon: CalendarDays },
  { href: "/tasks", label: "Daftar Tugas", icon: ClipboardList },
  { href: "/kpi", label: "Monitoring KPI", icon: BarChart3 },
];

type SidebarUser = {
  name: string;
  email: string;
  role: Role;
  title: string | null;
  departmentName: string | null;
};

function NavContent({
  user,
  pathname,
  onNavigate,
}: {
  user: SidebarUser;
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <>
      <div className="flex items-center gap-3 px-5 pb-8 pt-6">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500 text-white shadow-lg shadow-brand-500/20">
          <BusFront className="h-5 w-5" />
        </span>
        <div>
          <p className="text-[15px] font-bold tracking-tight text-white">
            BusOps Monitor
          </p>
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-400">
            Business Operation
          </p>
        </div>
      </div>

      <div className="px-3">
        <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-ink-500">
          Workspace
        </p>
        <nav className="space-y-1">
          {navItems.map((item) => {
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                className={cn(
                  "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
                  active
                    ? "bg-white/10 text-white shadow-sm ring-1 ring-white/10"
                    : "text-ink-300 hover:bg-white/5 hover:text-white",
                )}
              >
                <Icon
                  className={cn(
                    "h-[18px] w-[18px]",
                    active
                      ? "text-brand-300"
                      : "text-ink-400 group-hover:text-ink-200",
                  )}
                />
                <span className="flex-1">{item.label}</span>
                {active ? (
                  <ChevronRight className="h-4 w-4 text-brand-300" />
                ) : null}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="mx-3 mt-6 rounded-xl border border-white/10 bg-white/[0.04] p-3.5">
        <div className="flex items-center gap-2 text-brand-300">
          <ShieldCheck className="h-4 w-4" />
          <p className="text-[11px] font-bold uppercase tracking-wider">
            {ROLE_LABELS[user.role]}
          </p>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-ink-400">
          {user.departmentName ?? "Seluruh departemen"}
        </p>
      </div>

      <div className="mt-auto p-3">
        <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
          <div className="flex items-center gap-2.5">
            <Avatar
              name={user.name}
              initials={initials(user.name)}
              size="sm"
              className="ring-2 ring-white/10"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-white">
                {user.name}
              </p>
              <p className="truncate text-[10px] text-ink-400">{user.email}</p>
            </div>
            <form action="/api/auth/logout" method="post">
              <button
                type="submit"
                className="rounded-lg p-2 text-ink-400 transition hover:bg-white/10 hover:text-white"
                aria-label="Keluar"
                title="Keluar"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}

export function AppSidebar({ user }: { user: SidebarUser }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <>
      <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur lg:hidden">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white">
            <BusFront className="h-[18px] w-[18px]" />
          </span>
          <div>
            <p className="text-sm font-bold leading-tight text-ink-950">
              BusOps Monitor
            </p>
            <p className="text-[10px] font-medium text-ink-400">
              Business Operation
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="rounded-xl border border-slate-200 p-2 text-ink-600"
          aria-label="Buka menu"
        >
          <Menu className="h-5 w-5" />
        </button>
      </header>

      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Tutup menu"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-ink-950/50 backdrop-blur-sm"
          />
          <aside className="relative z-10 flex h-full w-[286px] animate-fade-in flex-col bg-ink-950 shadow-2xl">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-2 text-ink-400 hover:bg-white/10 hover:text-white"
              aria-label="Tutup menu"
            >
              <X className="h-5 w-5" />
            </button>
            <NavContent
              user={user}
              pathname={pathname}
              onNavigate={() => setOpen(false)}
            />
          </aside>
        </div>
      ) : null}

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 flex-col border-r border-white/5 bg-ink-950 lg:flex">
        <NavContent user={user} pathname={pathname} />
      </aside>
    </>
  );
}
