import { KeyRound, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AeiLogo } from "@/components/AeiLogo";
import { SetPasswordForm } from "@/components/set-password-form";
import { requireUser } from "@/lib/auth";
import { APP_SUBTITLE } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Buat Password Baru",
};

export const dynamic = "force-dynamic";

export default async function SetPasswordPage() {
  const user = await requireUser();

  if (!user.mustChangePassword) {
    redirect("/dashboard");
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-50 px-4 py-10">
      <div className="absolute inset-x-0 top-0 h-72 bg-aei-navy" />
      <div className="absolute left-1/2 top-0 h-72 w-full max-w-4xl -translate-x-1/2 bg-[radial-gradient(circle_at_50%_0%,rgba(0,168,181,0.24),transparent_65%)]" />

      <div className="relative z-10 w-full max-w-[480px]">
        <div className="mb-6 flex justify-center">
          <AeiLogo size="lg" showText onDark />
        </div>

        <div className="card p-6 sm:p-8">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-inset ring-brand-100">
            <KeyRound className="h-5 w-5" />
          </span>
          <h1 className="mt-4 text-xl font-bold tracking-tight text-ink-950">
            Buat Password Pribadi Baru
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-500">
            Halo <span className="font-semibold text-ink-700">{user.name}</span>.
            Anda masih memakai password sementara. Buat password pribadi sebelum
            melanjutkan ke dashboard.
          </p>

          <div className="my-5 flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-[11px] leading-relaxed text-amber-800 ring-1 ring-inset ring-amber-200">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
            Password minimal 6 karakter. Jangan bagikan password kepada siapa
            pun, termasuk rekan kerja.
          </div>

          <SetPasswordForm />
        </div>

        <p className="mt-5 text-center text-[10px] text-ink-400">
          {APP_SUBTITLE}
        </p>
      </div>
    </main>
  );
}
