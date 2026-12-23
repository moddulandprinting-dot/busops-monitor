"use client";

import {
  BarChart3,
  Building2,
  CalendarDays,
  ChevronRight,
  ClipboardList,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  ShieldCheck,
  UserRound,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { AeiLogo } from "@/components/AeiLogo";
import { ChangePasswordModal } from "@/components/change-password-modal";
import { Avatar } from "@/components/ui/avatar";
import { ROLE_LABELS, type Role } from "@/lib/constants";
import { cn, initials } from "@/lib/utils";

const navItems = [
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    managerOnly: false,
  },
  {
    href: "/weekly",
    label: "Weekly Board",
    icon: CalendarDays,
    managerOnly: false,
  },
  {
    href: "/tasks",
    label: "Daftar Tugas",
    icon: ClipboardList,
    managerOnly: false,
  },
  {
    href: "/kpi-department",
    label: "KPI Department",
    icon: Building2,
    managerOnly: false,
  },
  {
    href: "/kpi",
    label: "KPI Individual",
    icon: BarChart3,
    managerOnly: false,
  },
  {
    href: "/announcements",
    label: "Sharing & Info",
    icon: Megaphone,
    managerOnly: false,
  },
  {
    href: "/profile",
    label: "Profil Saya",
    icon: UserRound,
    managerOnly: false,
  },
  {
    href: "/users",
    label: "Manajemen User",
    icon: Users,
    managerOnly: true,
  },
];

type SidebarUser = {
  name: string;
  email: string;
  role: Role;
  title: string | null;
  departmentName: string | null;
  avatarUrl: string | null;
};

function NavContent({
  user,
  activePath,
  onNavigate,
  onSelect,
  onChangePassword,
}: {
  user: SidebarUser;
  activePath: string;
  onNavigate?: () => void;
  onSelect: (href: string) => void;
  onChangePassword: () => void;
}) {
  const visibleNavItems = navItems.filter(
    (item) =>
      !item.managerOnly || user.role === "HOD" || user.role === "SPV",
  );

  return (
    <>
      <div className="px-5 pb-6 pt-6">
        <AeiLogo size="sm" />
        <p className="mt-3 pl-1 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
          Business Operations Workspace
        </p>
      </div>

      <div className="px-3">
        <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
          Workspace
        </p>
        <nav className="space-y-1">
          {visibleNavItems.map((item) => {
            const active =
              activePath === item.href ||
              activePath.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={true}
                onClick={() => {
                  // Optimistic highlight: pindahkan active state seketika
                  // sebelum server selesai render route tujuan.
                  onSelect(item.href);
                  onNavigate?.();
                }}
                className={cn(
                  "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors duration-150",
                  active
                    ? "bg-aei-navy text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100 hover:text-aei-navy",
                )}
              >
                <Icon
                  className={cn(
                    "h-[18px] w-[18px] transition-colors duration-150",
                    active
                      ? "text-white"
                      : "text-slate-400 group-hover:text-aei-navy",
                  )}
                />
                <span className="flex-1">{item.label}</span>
                {active ? (
                  <ChevronRight className="h-4 w-4 text-white/80" />
                ) : null}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="mx-3 mt-6 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
        <div className="flex items-center gap-2 text-aei-teal">
          <ShieldCheck className="h-4 w-4" />
          <p className="text-[11px] font-bold uppercase tracking-wider">
            {ROLE_LABELS[user.role]}
          </p>
        </div>
        <p className="mt-1.5 text-xs font-medium leading-relaxed text-slate-600">
          {user.departmentName ?? "Seluruh Sub-Dept"}
        </p>
        <p className="mt-0.5 text-[10px] text-slate-400">
          Dept. Business Operation
        </p>
      </div>

      <div className="mt-auto p-3">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
          <div className="flex items-center gap-2.5">
            <Avatar
              name={user.name}
              initials={initials(user.name)}
              src={user.avatarUrl}
              size="sm"
              className="ring-2 ring-white"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-slate-800">
                {user.name}
              </p>
              <p className="truncate text-[10px] text-slate-500">
                {user.email}
              </p>
            </div>
            <button
              type="button"
              onClick={onChangePassword}
              className="rounded-lg p-2 text-slate-400 transition hover:bg-white hover:text-aei-navy"
              aria-label="Ubah password"
              title="Ubah password"
            >
              <KeyRound className="h-4 w-4" />
            </button>
            <form action="/api/auth/logout" method="post">
              <button
                type="submit"
                className="rounded-lg p-2 text-slate-400 transition hover:bg-white hover:text-aei-navy"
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
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [optimisticHref, setOptimisticHref] = useState<string | null>(null);

  useEffect(() => {
    setOpen(false);
    setOptimisticHref(null);
  }, [pathname]);

  const activePath = optimisticHref ?? pathname;

  return (
    <>
      <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur lg:hidden">
        <AeiLogo size="sm" />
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
            className="absolute inset-0 bg-aei-navy/60 backdrop-blur-sm"
          />
          <aside className="relative z-10 flex h-full w-[286px] animate-fade-in flex-col border-r border-slate-200 bg-white shadow-2xl">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-aei-navy"
              aria-label="Tutup menu"
            >
              <X className="h-5 w-5" />
            </button>
            <NavContent
              user={user}
              activePath={activePath}
              onNavigate={() => setOpen(false)}
              onSelect={setOptimisticHref}
              onChangePassword={() => {
                setOpen(false);
                setPasswordOpen(true);
              }}
            />
          </aside>
        </div>
      ) : null}

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 flex-col border-r border-slate-200 bg-white lg:flex">
        <NavContent
          user={user}
          activePath={activePath}
          onSelect={setOptimisticHref}
          onChangePassword={() => setPasswordOpen(true)}
        />
      </aside>

      {passwordOpen ? (
        <ChangePasswordModal onClose={() => setPasswordOpen(false)} />
      ) : null}
    </>
  );
}
