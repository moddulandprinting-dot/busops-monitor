import { CalendarDays } from "lucide-react";

import { NotificationBell } from "@/components/notification-bell";
import { UserMenu } from "@/components/user-menu";
import type { SessionUser } from "@/lib/auth";
import { APP_DEPARTMENT, APP_NAME } from "@/lib/constants";
import { getWeekOfMonth } from "@/lib/utils";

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
        <span className="font-semibold text-ink-800">{APP_NAME}</span>
        <span className="text-ink-300">/</span>
        <span>{APP_DEPARTMENT}</span>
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
        <NotificationBell />
        <UserMenu user={user} />
      </div>
    </header>
  );
}
