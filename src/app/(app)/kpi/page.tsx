import {
  BadgeCheck,
  BarChart3,
  Clock3,
  Download,
  Gauge,
  Info,
  Target,
  TrendingUp,
  Trophy,
  Users,
} from "lucide-react";
import Link from "next/link";

import { PageHeader } from "@/components/page-header";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty-state";
import { Progress } from "@/components/ui/progress";
import { requireUser } from "@/lib/auth";
import {
  COMPLETION_WEIGHTS,
  TASK_STATUS_LABELS,
  type TaskStatus,
} from "@/lib/constants";
import { getAssignableUsers, getStaff, getTasks } from "@/lib/data";
import { calculateKpi } from "@/lib/kpi";
import { cn, initials } from "@/lib/utils";

export const dynamic = "force-dynamic";

function kpiTone(score: number) {
  if (score >= 80)
    return {
      text: "text-emerald-600",
      bg: "bg-emerald-50 text-emerald-700 ring-emerald-200",
      bar: "bg-emerald-500",
    };
  if (score >= 60)
    return {
      text: "text-amber-600",
      bg: "bg-amber-50 text-amber-700 ring-amber-200",
      bar: "bg-amber-500",
    };
  return {
    text: "text-rose-600",
    bg: "bg-rose-50 text-rose-700 ring-rose-200",
    bar: "bg-rose-500",
  };
}

const formulaStatuses: TaskStatus[] = [
  "approved",
  "submitted",
  "in_progress",
  "todo",
];

export default async function KpiPage({
  searchParams,
}: {
  searchParams: { role?: string | string[] };
}) {
  const user = await requireUser();

  const roleParam = Array.isArray(searchParams.role)
    ? searchParams.role[0]
    : searchParams.role;
  const roleFilter: "all" | "SPV" | "STAFF" =
    roleParam === "SPV" || roleParam === "STAFF" ? roleParam : "all";

  const [baseMembers, tasks] = await Promise.all([
    user.role === "HOD"
      ? getAssignableUsers(user)
      : getStaff(user).then((members) =>
          members.map((member) => ({ ...member, role: "STAFF" as const })),
        ),
    getTasks(user),
  ]);

  const members =
    user.role === "HOD" && roleFilter !== "all"
      ? baseMembers.filter((member) => member.role === roleFilter)
      : baseMembers;

  const tasksByStaff = new Map<number, typeof tasks>();
  for (const task of tasks) {
    const list = tasksByStaff.get(task.assigneeId) ?? [];
    list.push(task);
    tasksByStaff.set(task.assigneeId, list);
  }

  const rows = members
    .map((member) => {
      const memberTasks = tasksByStaff.get(member.id) ?? [];
      const kpi = calculateKpi(
        memberTasks.map((task) => ({
          status: task.status,
          onTime: task.onTime,
          qualityScore: task.qualityScore,
        })),
      );
      return { ...member, kpi };
    })
    .sort((a, b) => b.kpi.finalScore - a.kpi.finalScore);

  const average = (values: number[]) =>
    values.length === 0
      ? 0
      : Math.round(
          (values.reduce((total, value) => total + value, 0) / values.length) *
            10,
        ) / 10;

  const averageKpi = average(rows.map((row) => row.kpi.finalScore));
  const averageOnTime = average(rows.map((row) => row.kpi.onTimeRate));
  const averageQuality = average(rows.map((row) => row.kpi.qualityScore));
  const reviewedTasks = rows.reduce(
    (total, row) => total + row.kpi.reviewedTasks,
    0,
  );

  return (
    <div>
      <PageHeader
        eyebrow="Performance Monitoring"
        title="Monitoring KPI Individu"
        description="Skor KPI dihitung otomatis dari penyelesaian tugas, ketepatan waktu, dan kualitas hasil kerja yang telah divalidasi SPV."
        action={
          <div className="flex flex-wrap items-center gap-2">
            {user.role === "HOD" ? (
              <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
                {(
                  [
                    { value: "all", label: "Semua Role" },
                    { value: "SPV", label: "SPV" },
                    { value: "STAFF", label: "Staff" },
                  ] as const
                ).map((option) => (
                  <Link
                    key={option.value}
                    href={
                      option.value === "all" ? "/kpi" : `/kpi?role=${option.value}`
                    }
                    className={cn(
                      "rounded-lg px-3 py-2 text-xs font-semibold transition",
                      roleFilter === option.value
                        ? "bg-ink-950 text-white shadow-sm"
                        : "text-ink-500 hover:bg-slate-100 hover:text-ink-800",
                    )}
                  >
                    {option.label}
                  </Link>
                ))}
              </div>
            ) : null}
            <a href="/api/kpi/export" className="btn-primary">
              <Download className="h-4 w-4" />
              Ekspor Rapor CSV
            </a>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold text-ink-400">Rata-rata KPI</p>
              <p className="mt-2 text-2xl font-bold text-ink-950">
                {averageKpi.toFixed(1)}
                <span className="ml-1 text-xs font-medium text-ink-400">/100</span>
              </p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600 ring-1 ring-inset ring-violet-100">
              <Gauge className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-3 text-[11px] text-ink-400">
            Rata-rata skor akhir seluruh anggota
          </p>
        </div>

        <div className="card p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold text-ink-400">
                Anggota Termonitor
              </p>
              <p className="mt-2 text-2xl font-bold text-ink-950">
                {members.length}
              </p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-inset ring-brand-100">
              <Users className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-3 text-[11px] text-ink-400">
            Sesuai cakupan departemen Anda
          </p>
        </div>

        <div className="card p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold text-ink-400">
                Rata-rata On-Time
              </p>
              <p className="mt-2 text-2xl font-bold text-ink-950">
                {averageOnTime.toFixed(1)}
                <span className="ml-0.5 text-sm">%</span>
              </p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-inset ring-emerald-100">
              <Clock3 className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-3 text-[11px] text-ink-400">
            Berdasarkan tugas yang sudah direview
          </p>
        </div>

        <div className="card p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold text-ink-400">
                Tugas Tereview
              </p>
              <p className="mt-2 text-2xl font-bold text-ink-950">
                {reviewedTasks}
              </p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 ring-1 ring-inset ring-amber-100">
              <BadgeCheck className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-3 text-[11px] text-ink-400">
            Approved + revisi dengan nilai kualitas
          </p>
        </div>
      </div>

      <section className="card mt-5 overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-ink-400" />
            <h2 className="text-sm font-bold text-ink-900">KPI per Anggota</h2>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-ink-500">
              {rows.length}
            </span>
          </div>
          <p className="flex items-center gap-1.5 text-[10px] font-medium text-ink-400">
            <Info className="h-3.5 w-3.5" />
            Skor dihitung dari seluruh tugas dalam scope Anda
          </p>
        </div>

        {rows.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px]">
              <thead className="border-b border-slate-100 bg-slate-50/60">
                <tr>
                  <th className="table-head w-12">Rank</th>
                  <th className="table-head">Anggota</th>
                  <th className="table-head">Tugas</th>
                  <th className="table-head w-44">Completion</th>
                  <th className="table-head">On-Time</th>
                  <th className="table-head">Quality</th>
                  <th className="table-head w-48">Skor Akhir KPI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row, index) => {
                  const tone = kpiTone(row.kpi.finalScore);
                  return (
                    <tr key={row.id} className="hover:bg-slate-50/60">
                      <td className="table-cell">
                        {index === 0 ? (
                          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-50 text-amber-600 ring-1 ring-inset ring-amber-200">
                            <Trophy className="h-3.5 w-3.5" />
                          </span>
                        ) : (
                          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-50 text-[10px] font-bold text-ink-400 ring-1 ring-inset ring-slate-200">
                            {index + 1}
                          </span>
                        )}
                      </td>
                      <td className="table-cell">
                        <div className="flex items-center gap-2.5">
                          <Avatar
                            name={row.name}
                            initials={initials(row.name)}
                            size="sm"
                          />
                          <div>
                            <div className="flex items-center gap-1.5">
                              <p className="text-xs font-semibold text-ink-800">
                                {row.name}
                              </p>
                              <span
                                className={cn(
                                  "pill px-1.5 py-0.5 text-[9px]",
                                  row.role === "SPV"
                                    ? "bg-brand-50 text-brand-700 ring-brand-200"
                                    : "bg-slate-50 text-slate-600 ring-slate-200",
                                )}
                              >
                                {row.role === "SPV" ? "SPV" : "Staff"}
                              </span>
                            </div>
                            <p className="text-[10px] text-ink-400">
                              {row.departmentName} · {row.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="table-cell">
                        <p className="text-xs font-bold text-ink-800">
                          {row.kpi.totalTasks}
                        </p>
                        <p className="text-[10px] text-emerald-600">
                          {row.kpi.approvedTasks} approved
                        </p>
                      </td>
                      <td className="table-cell">
                        <div className="flex items-center gap-2">
                          <Progress
                            value={row.kpi.completionRate}
                            className="h-1.5 flex-1"
                            barClassName="bg-brand-500"
                          />
                          <span className="w-10 text-right text-[11px] font-semibold text-ink-600">
                            {row.kpi.completionRate.toFixed(0)}%
                          </span>
                        </div>
                      </td>
                      <td className="table-cell">
                        <span className="text-xs font-semibold text-ink-700">
                          {row.kpi.onTimeRate.toFixed(1)}%
                        </span>
                      </td>
                      <td className="table-cell">
                        <span className="text-xs font-semibold text-ink-700">
                          {row.kpi.qualityScore.toFixed(1)}
                        </span>
                      </td>
                      <td className="table-cell">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`inline-flex min-w-[48px] justify-center rounded-lg px-2 py-1 text-xs font-bold ring-1 ring-inset ${tone.bg}`}
                          >
                            {row.kpi.finalScore.toFixed(1)}
                          </span>
                          <Progress
                            value={row.kpi.finalScore}
                            className="h-1.5 flex-1"
                            barClassName={tone.bar}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-5">
            <EmptyState
              icon={Users}
              title="Belum ada anggota untuk dinilai"
              description="Mulai tambahkan anggota tim di menu Manajemen User. KPI akan muncul setelah anggota dan tugas tersedia."
            />
          </div>
        )}
      </section>

      <div className="mt-5 grid gap-5 xl:grid-cols-12">
        <section className="card p-5 xl:col-span-8">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-inset ring-brand-100">
              <Target className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-ink-900">
                Cara Perhitungan Skor
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-ink-400">
                Bobot final: 50% completion rate, 30% on-time delivery, dan 20%
                quality score dari review SPV.
              </p>
            </div>
          </div>

          <div className="mt-5 rounded-xl bg-ink-950 p-4 text-white">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-ink-400">
              Formula
            </p>
            <p className="mt-2 text-sm font-semibold leading-relaxed">
              Skor Akhir KPI ={" "}
              <span className="text-brand-300">(50% × Completion Rate)</span> +{" "}
              <span className="text-emerald-300">(30% × On-Time Delivery)</span>{" "}
              + <span className="text-amber-300">(20% × Quality Score)</span>
            </p>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {formulaStatuses.map((status) => (
              <div
                key={status}
                className="rounded-xl border border-slate-100 bg-slate-50/60 p-3"
              >
                <p className="text-[10px] font-semibold text-ink-400">
                  {TASK_STATUS_LABELS[status]}
                </p>
                <p className="mt-1 text-lg font-bold text-ink-800">
                  {COMPLETION_WEIGHTS[status]}
                </p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[10px] leading-relaxed text-ink-400">
            Completion rate adalah rata-rata bobot status seluruh tugas. Status
            revisi dihitung setara in progress. On-time dan quality hanya
            dihitung dari tugas yang sudah direview.
          </p>
        </section>

        <section className="card p-5 xl:col-span-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-emerald-500" />
            <h2 className="text-sm font-bold text-ink-900">Peringkat Teratas</h2>
          </div>
          <p className="mt-1 text-xs text-ink-400">
            Kontribusi KPI tertinggi dalam scope Anda.
          </p>

          {rows.length > 0 ? (
            <div className="mt-5 space-y-4">
              {rows.slice(0, 3).map((row, index) => {
                const tone = kpiTone(row.kpi.finalScore);
                return (
                  <div key={row.id} className="flex items-center gap-3">
                    <span className="w-4 text-[10px] font-bold text-ink-300">
                      {index + 1}
                    </span>
                    <Avatar
                      name={row.name}
                      initials={initials(row.name)}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-xs font-semibold text-ink-800">
                          {row.name}
                        </p>
                        <span className={`text-xs font-bold ${tone.text}`}>
                          {row.kpi.finalScore.toFixed(1)}
                        </span>
                      </div>
                      <Progress
                        value={row.kpi.finalScore}
                        className="mt-1.5 h-1.5"
                        barClassName={tone.bar}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="mt-5">
              <EmptyState
                icon={Trophy}
                title="Belum ada peringkat"
                description="Peringkat KPI akan tampil setelah ada anggota tim dengan tugas yang dinilai."
              />
            </div>
          )}

          <div className="mt-5 flex items-center gap-2 rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-[10px] leading-relaxed text-ink-500">
            <Info className="h-4 w-4 shrink-0 text-ink-400" />
            Skor ≥ 80 sangat baik, 60–79 cukup, dan &lt; 60 perlu perhatian.
          </div>
        </section>
      </div>
    </div>
  );
}
