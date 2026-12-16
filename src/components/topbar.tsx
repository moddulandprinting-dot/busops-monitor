import { Bell, CalendarDays } from "lucide-react";

import { Avatar } from "@/components/ui/avatar";
import type { SessionUser } from "@/lib/auth";
import { ROLE_LABELS } from "@/lib/constants";
import { getWeekOfMonth, initials } from "@/lib/utils";

export function Topbar({ user }: { user: SessionUser }) {
  const today = new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  return (
    <header className="sticky top-0 z-20 hidden h-16 items-center justify-between border-b border-slate-200/80 bg-white/85 px-8 backdrop-blur-md lg:flex">
      <div className="flex items-center gap-2 text-sm text-ink-500">
        <span className="font-semibold text-ink-800">AEI Business Operation</span>
        <span className="text-ink-300">/</span>
        <span>Workspace</span>
      </div>

      <div className="flex items-center gap-5">
        <div className="flex items-center gap-2 text-xs font-medium text-ink-500">
          <CalendarDays className="h-4 w-4 text-ink-400" />
          <span className="capitalize">{today}</span>
          <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-bold text-brand-700 ring-1 ring-inset ring-brand-100">
            Minggu ke-{getWeekOfMonth()}
          </span>
        </div>
        <span className="h-6 w-px bg-slate-200" />
        <button
          type="button"
          className="relative rounded-xl border border-slate-200 bg-white p-2 text-ink-500 shadow-sm transition hover:bg-slate-50 hover:text-ink-800"
          aria-label="Notifikasi"
        >
          <Bell className="h-4 w-4" />
          <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-rose-500 ring-2 ring-white" />
        </button>
        <div className="flex items-center gap-2.5">
          <Avatar name={user.name} initials={initials(user.name)} size="sm" />
          <div className="leading-tight">
            <p className="text-xs font-semibold text-ink-900">{user.name}</p>
            <p className="text-[10px] text-ink-400">
              {ROLE_LABELS[user.role]}
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}
