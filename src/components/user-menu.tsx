"use client";

import { ChevronDown, KeyRound, LogOut, UserRound } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { ChangePasswordModal } from "@/components/change-password-modal";
import { Avatar } from "@/components/ui/avatar";
import { ROLE_LABELS, type Role } from "@/lib/constants";
import { cn, initials } from "@/lib/utils";

type UserMenuUser = {
  name: string;
  role: Role;
  avatarUrl: string | null;
};

export function UserMenu({
  user,
  compact = false,
}: {
  user: UserMenuUser;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Menu akun"
        title="Menu akun"
        className={cn(
          "flex items-center gap-2.5 rounded-xl px-1.5 py-1 transition hover:bg-slate-50",
          compact && "px-1",
        )}
      >
        <Avatar
          name={user.name}
          initials={initials(user.name)}
          src={user.avatarUrl}
          size="sm"
        />
        {compact ? null : (
          <>
            <div className="text-left leading-tight">
              <p className="text-xs font-semibold text-ink-900">{user.name}</p>
              <p className="text-[10px] text-ink-400">
                {ROLE_LABELS[user.role]}
              </p>
            </div>
            <ChevronDown
              className={cn(
                "h-3.5 w-3.5 text-ink-400 transition-transform",
                open && "rotate-180",
              )}
            />
          </>
        )}
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lift"
        >
          <div className="border-b border-slate-100 px-3 py-2.5">
            <p className="truncate text-xs font-semibold text-ink-900">
              {user.name}
            </p>
            <p className="text-[10px] text-ink-400">{ROLE_LABELS[user.role]}</p>
          </div>

          <Link
            href="/profile"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-ink-600 transition hover:bg-slate-50 hover:text-aei-navy"
          >
            <UserRound className="h-4 w-4 text-ink-400" />
            Profil Saya
          </Link>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              setPasswordOpen(true);
            }}
            className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-xs font-medium text-ink-600 transition hover:bg-slate-50 hover:text-aei-navy"
          >
            <KeyRound className="h-4 w-4 text-ink-400" />
            Ubah Password
          </button>

          <form
            action="/api/auth/logout"
            method="post"
            className="border-t border-slate-100"
          >
            <button
              type="submit"
              role="menuitem"
              className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-xs font-medium text-rose-600 transition hover:bg-rose-50"
            >
              <LogOut className="h-4 w-4" />
              Keluar
            </button>
          </form>
        </div>
      ) : null}

      {passwordOpen ? (
        <ChangePasswordModal onClose={() => setPasswordOpen(false)} />
      ) : null}
    </div>
  );
}
