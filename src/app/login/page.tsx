import {
  BarChart3,
  CalendarCheck2,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type { Metadata } from "next";

import { AeiLogo } from "@/components/AeiLogo";
import { LoginForm } from "@/components/login-form";

export const metadata: Metadata = {
  title: "Masuk",
};

const highlights = [
  {
    icon: CalendarCheck2,
    title: "Weekly time management",
    description: "Jadwal Senin–Sabtu, penugasan, dan progres per staff.",
  },
  {
    icon: BarChart3,
    title: "KPI yang terukur",
    description: "Completion, on-time delivery, dan quality score otomatis.",
  },
  {
    icon: ShieldCheck,
    title: "Review berlapis",
    description: "Validasi SPV dengan catatan, penilaian, dan status revisi.",
  },
];

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-[1.05fr_1fr]">
      <section className="relative hidden overflow-hidden bg-aei-navy p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">
        <div className="absolute inset-0 hero-grid" />
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-brand-500/25 blur-3xl" />
        <div className="absolute -bottom-24 left-1/3 h-80 w-80 rounded-full bg-cyan-400/10 blur-3xl" />

        <div className="relative">
          <AeiLogo size="lg" showText onDark />

          <div className="mt-14 max-w-xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] font-semibold text-brand-200">
              <Sparkles className="h-3.5 w-3.5" />
              Weekly operations, one clear view
            </div>
            <h1 className="text-balance text-4xl font-bold leading-[1.1] tracking-tight xl:text-5xl">
              Kelola pekerjaan mingguan. Ukur performa dengan jelas.
            </h1>
            <p className="mt-5 max-w-lg text-sm leading-relaxed text-ink-300">
              Workspace terpadu untuk HOD, SPV, dan staff Business Operations
              Department PT Anemone Educipta Investa dalam merencanakan tugas,
              melakukan validasi, dan memantau KPI.
            </p>

            <div className="mt-10 space-y-3">
              {highlights.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-sm"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-500/15 text-brand-300">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-white">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-ink-400">
                        {item.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="relative mt-12 flex items-center gap-2 text-[11px] text-ink-500">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
          Secure session · Role-based access · Neon PostgreSQL
        </div>
      </section>

      <section className="flex min-h-screen flex-col justify-center px-4 py-8 sm:px-8 lg:px-12 xl:px-20">
        <div className="mx-auto w-full max-w-[540px]">
          <div className="mb-7 lg:hidden">
            <AeiLogo size="sm" showText />
          </div>
          <LoginForm />
        </div>
      </section>
    </div>
  );
}
