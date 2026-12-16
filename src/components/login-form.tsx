"use client";

import {
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  Mail,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { SeedButton } from "@/components/seed-button";
import { DEMO_ACCOUNTS, type Role } from "@/lib/constants";

type DemoAccount = (typeof DEMO_ACCOUNTS)[number];

const roleStyles: Record<Role, string> = {
  HOD: "bg-violet-50 text-violet-700 ring-violet-200",
  SPV: "bg-brand-50 text-brand-700 ring-brand-200",
  STAFF: "bg-emerald-50 text-emerald-700 ring-emerald-200",
};

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [activeDemo, setActiveDemo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function login(credentials: { email: string; password: string }) {
    setError(null);
    setLoading(true);
    setActiveDemo(credentials.email);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(credentials),
      });
      const data = (await response.json()) as {
        error?: string;
        redirectTo?: string;
      };

      if (!response.ok) {
        setError(data.error ?? "Login gagal. Silakan coba lagi.");
        return;
      }

      router.replace(data.redirectTo ?? "/dashboard");
      router.refresh();
    } catch {
      setError("Tidak dapat menghubungi server. Coba lagi.");
    } finally {
      setLoading(false);
      setActiveDemo(null);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void login({ email, password });
  }

  function quickLogin(account: DemoAccount) {
    setEmail(account.email);
    setPassword(account.password);
    void login({ email: account.email, password: account.password });
  }

  return (
    <div className="space-y-5">
      <div className="card p-6 sm:p-7">
        <div className="mb-6">
          <h2 className="text-xl font-bold tracking-tight text-ink-950">
            Masuk ke workspace
          </h2>
          <p className="mt-1 text-sm text-ink-500">
            Gunakan email kantor dan password Anda.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="field-label">
              Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="nama@corp.id"
                className="input pl-10"
              />
            </div>
          </div>

          <div>
            <label htmlFor="password" className="field-label">
              Password
            </label>
            <div className="relative">
              <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Masukkan password"
                className="input px-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-ink-400 hover:bg-slate-100 hover:text-ink-600"
                aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {error ? (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium leading-relaxed text-rose-700"
            >
              {error}
            </div>
          ) : null}

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full py-3"
          >
            {loading && !activeDemo ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ArrowRight className="h-4 w-4" />
            )}
            {loading && !activeDemo ? "Memeriksa..." : "Masuk"}
          </button>
        </form>
      </div>

      <div className="card p-5 sm:p-6">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-brand-600" />
              <h3 className="text-sm font-bold text-ink-900">
                Quick Demo Login
              </h3>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-ink-400">
              Pilih role untuk langsung masuk tanpa mengetik kredensial.
            </p>
          </div>
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          {DEMO_ACCOUNTS.map((account) => {
            const isLoading = loading && activeDemo === account.email;
            return (
              <button
                key={account.email}
                type="button"
                disabled={loading}
                onClick={() => quickLogin(account)}
                className="group flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 text-left transition hover:border-brand-300 hover:bg-brand-50/40 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-ink-500 transition group-hover:bg-white group-hover:text-brand-600">
                  {isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : account.role === "STAFF" ? (
                    <UserRound className="h-4 w-4" />
                  ) : (
                    <ShieldCheck className="h-4 w-4" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span className="truncate text-xs font-bold text-ink-800">
                      {account.name}
                    </span>
                  </span>
                  <span className="mt-0.5 block truncate text-[10px] text-ink-400">
                    {account.department}
                  </span>
                </span>
                <span
                  className={`shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-bold ring-1 ring-inset ${roleStyles[account.role]}`}
                >
                  {account.role === "STAFF" ? "Staff" : account.role}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-4 border-t border-slate-100 pt-4">
          <SeedButton />
          <p className="mt-2 text-center text-[10px] leading-relaxed text-ink-400">
            Password seluruh akun demo: <span className="font-semibold">123456</span>
          </p>
        </div>
      </div>
    </div>
  );
}
