"use client";

import {
  AlertTriangle,
  ArrowUpRight,
  Bell,
  CheckCheck,
  ClipboardCheck,
  Clock3,
  ListTodo,
  Loader2,
  Megaphone,
  RefreshCw,
  RotateCcw,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

import { StatusBadge } from "@/components/ui/badges";
import type { TaskStatus } from "@/lib/constants";
import { cn, formatDateShort } from "@/lib/utils";

type NotificationReason =
  | "submitted"
  | "overdue"
  | "todo"
  | "in_progress"
  | "revision";

type NotificationItem = {
  id: string;
  kind: "task" | "announcement";
  title: string;
  message: string;
  href: string;
  taskId?: number;
  reason?: NotificationReason;
  status?: TaskStatus;
  assigneeName?: string;
  departmentName?: string;
  dueDate?: string;
  week?: number;
  dayOfWeek?: number;
  overdue?: boolean;
  authorName?: string;
  createdAt?: string;
};

const reasonStyles: Record<
  NotificationReason,
  { icon: LucideIcon; iconClass: string }
> = {
  submitted: {
    icon: ClipboardCheck,
    iconClass: "bg-amber-50 text-amber-600 ring-amber-100",
  },
  overdue: {
    icon: AlertTriangle,
    iconClass: "bg-rose-50 text-rose-600 ring-rose-100",
  },
  todo: {
    icon: ListTodo,
    iconClass: "bg-brand-50 text-brand-600 ring-brand-100",
  },
  in_progress: {
    icon: Clock3,
    iconClass: "bg-blue-50 text-blue-600 ring-blue-100",
  },
  revision: {
    icon: RotateCcw,
    iconClass: "bg-rose-50 text-rose-600 ring-rose-100",
  },
};

const announcementStyle = {
  icon: Megaphone,
  iconClass: "bg-violet-50 text-violet-600 ring-violet-100",
};

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/notifications", {
        cache: "no-store",
      });
      if (!response.ok) {
        setError(
          response.status === 401
            ? "Sesi tidak valid. Muat ulang halaman."
            : "Gagal memuat notifikasi.",
        );
        return;
      }
      const data = (await response.json()) as {
        count?: number;
        items?: NotificationItem[];
      };
      setItems(data.items ?? []);
      setCount(data.count ?? data.items?.length ?? 0);
      setError(null);
    } catch {
      setError("Tidak dapat menghubungi server.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  function toggleOpen() {
    if (!open) void load();
    setOpen((value) => !value);
  }

  const hasNotifications = count > 0;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={toggleOpen}
        className="relative rounded-xl border border-slate-200 bg-white p-2 text-ink-500 shadow-sm transition hover:bg-slate-50 hover:text-ink-800"
        aria-label={
          hasNotifications ? `Notifikasi (${count} baru)` : "Notifikasi"
        }
        aria-haspopup="true"
        aria-expanded={open}
      >
        <Bell className="h-4 w-4" />
        {hasNotifications ? (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold leading-none text-white ring-2 ring-white">
            {count > 9 ? "9+" : count}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="absolute right-0 top-full z-50 mt-2 w-[340px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-brand-600" />
              <p className="text-sm font-bold text-ink-900">Notifikasi</p>
              {hasNotifications ? (
                <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-600 ring-1 ring-inset ring-rose-200">
                  {count}
                </span>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => void load()}
              className="rounded-lg p-1.5 text-ink-400 transition hover:bg-slate-100 hover:text-ink-700"
              aria-label="Muat ulang notifikasi"
            >
              <RefreshCw
                className={cn("h-3.5 w-3.5", loading && "animate-spin")}
              />
            </button>
          </div>

          {loading && items.length === 0 ? (
            <div className="flex items-center justify-center gap-2 px-4 py-10 text-xs font-medium text-ink-400">
              <Loader2 className="h-4 w-4 animate-spin" />
              Memuat notifikasi...
            </div>
          ) : error ? (
            <div className="px-4 py-8 text-center">
              <AlertTriangle className="mx-auto h-5 w-5 text-rose-500" />
              <p className="mt-2 text-xs font-medium text-rose-600">{error}</p>
              <button
                type="button"
                onClick={() => void load()}
                className="btn-secondary mt-3 px-3 py-1.5 text-[11px]"
              >
                Coba lagi
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-1 ring-inset ring-emerald-100">
                <CheckCheck className="h-5 w-5" />
              </span>
              <p className="mt-3 text-xs font-semibold text-ink-700">
                Tidak ada notifikasi baru saat ini.
              </p>
              <p className="mt-1 text-[10px] leading-relaxed text-ink-400">
                Semua tugas dalam scope Anda terkendali.
              </p>
            </div>
          ) : (
            <div className="max-h-[380px] overflow-y-auto">
              {items.map((item) => {
                const isAnnouncement = item.kind === "announcement";
                const meta =
                  !isAnnouncement && item.reason
                    ? reasonStyles[item.reason]
                    : null;
                const Icon = isAnnouncement
                  ? announcementStyle.icon
                  : (meta?.icon ?? Bell);
                const iconClass = isAnnouncement
                  ? announcementStyle.iconClass
                  : (meta?.iconClass ??
                    "bg-slate-50 text-ink-500 ring-slate-100");

                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className="group flex items-start gap-3 border-b border-slate-50 px-4 py-3 transition last:border-b-0 hover:bg-slate-50"
                  >
                    <span
                      className={cn(
                        "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset",
                        iconClass,
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-start justify-between gap-2">
                        <span className="line-clamp-2 text-xs font-semibold leading-relaxed text-ink-800">
                          {item.title}
                        </span>
                        <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-300 group-hover:text-brand-600" />
                      </span>
                      <span className="mt-1 flex flex-wrap items-center gap-1.5">
                        {isAnnouncement ? (
                          <span className="pill bg-violet-50 text-violet-700 ring-violet-200">
                            Info
                          </span>
                        ) : item.status ? (
                          <StatusBadge status={item.status} dot={false} />
                        ) : null}
                        {item.overdue && item.reason !== "overdue" ? (
                          <span className="pill bg-rose-50 text-rose-700 ring-rose-200">
                            Overdue
                          </span>
                        ) : null}
                        <span className="text-[10px] font-medium text-ink-400">
                          {item.message}
                        </span>
                      </span>
                      <span className="mt-1 block truncate text-[10px] text-ink-400">
                        {isAnnouncement
                          ? `${item.authorName ?? "Tim"} · ${
                              item.departmentName ?? "Semua Departemen"
                            }${
                              item.createdAt
                                ? ` · ${formatDateShort(item.createdAt.slice(0, 10))}`
                                : ""
                            }`
                          : `${item.assigneeName ?? "-"} · ${
                              item.departmentName ?? "-"
                            } · Due ${formatDateShort(item.dueDate)}`}
                      </span>
                    </span>
                  </Link>
                );
              })}
            </div>
          )}

          <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/60 px-4 py-2.5">
            <Link
              href="/tasks"
              onClick={() => setOpen(false)}
              className="flex items-center gap-1.5 text-[11px] font-semibold text-brand-600 transition hover:text-brand-700"
            >
              Lihat semua tugas
              <ArrowUpRight className="h-3 w-3" />
            </Link>
            <Link
              href="/announcements"
              onClick={() => setOpen(false)}
              className="flex items-center gap-1.5 text-[11px] font-semibold text-ink-500 transition hover:text-ink-800"
            >
              Info departemen
              <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}
