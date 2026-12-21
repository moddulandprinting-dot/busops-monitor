import {
  ArrowUpRight,
  BadgeCheck,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Gauge,
  Inbox,
  ListTodo,
  TrendingUp,
  Users,
} from "lucide-react";
import Link from "next/link";

import { PageHeader } from "@/components/page-header";
import { PriorityBadge, StatusBadge } from "@/components/ui/badges";
import { EmptyState } from "@/components/ui/empty-state";
import { Progress } from "@/components/ui/progress";
import { getScopedDepartments, getStaff, getTasks } from "@/lib/data";
import { requireUser } from "@/lib/auth";
import {
  DAY_LABELS,
  TASK_STATUSES,
  TASK_STATUS_LABELS,
  type TaskStatus,
} from "@/lib/constants";
import { calculateKpi } from "@/lib/kpi";
import { formatDateShort, getWeekOfMonth } from "@/lib/utils";

const priorityRank = { high: 0, medium: 1, low: 2 };

const statusBar: Record<TaskStatus, string> = {
  todo: "bg-slate-400",
  in_progress: "bg-blue-500",
  submitted: "bg-amber-500",
  approved: "bg-emerald-500",
  revision: "bg-rose-500",
};

function kpiTone(score: number) {
  if (score >= 80)
    return {
      text: "text-emerald-600",
      bar: "bg-emerald-500",
      soft: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    };
  if (score >= 60)
    return {
      text: "text-amber-600",
      bar: "bg-amber-500",
      soft: "bg-amber-50 text-amber-700 ring-amber-200",
    };
  return {
    text: "text-rose-600",
    bar: "bg-rose-500",
    soft: "bg-rose-50 text-rose-700 ring-rose-200",
  };
}

function MetricCard({
  label,
  value,
  helper,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string;
  helper: string;
  icon: typeof ClipboardList;
  tone: "brand" | "emerald" | "amber" | "violet";
}) {
  const tones = {
    brand: "bg-brand-50 text-brand-600 ring-brand-100",
    emerald: "bg-emerald-50 text-emerald-600 ring-emerald-100",
    amber: "bg-amber-50 text-amber-600 ring-amber-100",
    violet: "bg-violet-50 text-violet-600 ring-violet-100",
  };

  return (
    <div className="card p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold text-ink-400">{label}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-ink-950">
            {value}
          </p>
        </div>
        <span
          className={`flex h-10 w-10 items-center justify-center rounded-xl ring-1 ring-inset ${tones[tone]}`}
        >
          <Icon className="h-5 w-5" />
        </span>
      </div>
      <p className="mt-3 text-[11px] leading-relaxed text-ink-400">{helper}</p>
    </div>
  );
}

export default async function DashboardPage() {
  const user = await requireUser();
  const currentWeek = getWeekOfMonth();
  const [weekTasks, staff, departments] = await Promise.all([
    getTasks(user, { week: currentWeek }),
    getStaff(user),
    getScopedDepartments(user),
  ]);

  const tasksByStaff = new Map<number, typeof weekTasks>();
  for (const task of weekTasks) {
    const list = tasksByStaff.get(task.assigneeId) ?? [];
    list.push(task);
    tasksByStaff.set(task.assigneeId, list);
  }

  const kpiByStaff = new Map(
    staff.map((member) => {
      const tasks = tasksByStaff.get(member.id) ?? [];
      return [
        member.id,
        calculateKpi(
          tasks.map((task) => ({
            status: task.status,
            onTime: task.onTime,
            qualityScore: task.qualityScore,
          })),
        ),
      ] as const;
    }),
  );

  const approvedCount = weekTasks.filter(
    (task) => task.status === "approved",
  ).length;
  const submittedCount = weekTasks.filter(
    (task) => task.status === "submitted",
  ).length;
  const averageKpi =
    staff.length === 0
      ? 0
      : Math.round(
          (staff.reduce(
            (total, member) => total + (kpiByStaff.get(member.id)?.finalScore ?? 0),
            0,
          ) /
            staff.length) *
            10,
        ) / 10;

  const priorityTasks = [...weekTasks]
    .filter((task) => task.status !== "approved")
    .sort((a, b) => {
      const priorityDiff =
        priorityRank[a.priority] - priorityRank[b.priority];
      if (priorityDiff !== 0) return priorityDiff;
      return a.dueDate.localeCompare(b.dueDate);
    })
    .slice(0, 5);

  const reviewQueue = weekTasks
    .filter((task) => task.status === "submitted")
    .slice(0, 4);

  const departmentPerformance = [...departments]
    .sort(
      (a, b) =>
        ["Finance", "Accounting", "Tax", "Warehouse"].indexOf(a.name) -
        ["Finance", "Accounting", "Tax", "Warehouse"].indexOf(b.name),
    )
    .map((department, index) => {
      const members = staff.filter(
        (member) => member.departmentId === department.id,
      );
      const scores = members.map(
        (member) => kpiByStaff.get(member.id)?.finalScore ?? 0,
      );
      const score =
        scores.length === 0
          ? 0
          : Math.round(
              (scores.reduce((total, value) => total + value, 0) /
                scores.length) *
                10,
            ) / 10;
      return {
        ...department,
        score,
        staffCount: members.length,
        taskCount: weekTasks.filter(
          (task) => task.departmentId === department.id,
        ).length,
        color: [
          "bg-brand-500",
          "bg-emerald-500",
          "bg-amber-500",
          "bg-violet-500",
        ][index % 4],
      };
    });

  const rankedStaff = [...staff]
    .map((member) => ({
      ...member,
      kpi: kpiByStaff.get(member.id),
    }))
    .sort((a, b) => (b.kpi?.finalScore ?? 0) - (a.kpi?.finalScore ?? 0));

  const statusCounts = TASK_STATUSES.map((status) => ({
    status,
    count: weekTasks.filter((task) => task.status === status).length,
  }));

  const greeting =
    user.role === "HOD"
      ? "Executive Dashboard"
      : user.role === "SPV"
        ? "Team Dashboard"
        : "My Dashboard";

  return (
    <div>
      <PageHeader
        eyebrow={`Week ${currentWeek} · Business Operations Workspace`}
        title={greeting}
        description={
          user.role === "HOD"
            ? "Ringkasan performa seluruh departemen, antrean validasi, dan prioritas minggu ini."
            : user.role === "SPV"
              ? "Pantau beban kerja tim, validasi laporan, dan capaian KPI anggota Anda."
              : "Lihat tugas minggu ini, status pekerjaan, dan skor KPI Anda."
        }
        action={
          <Link href="/weekly" className="btn-secondary">
            <CalendarClock className="h-4 w-4" />
            Buka Weekly Board
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Total Tugas Minggu Ini"
          value={String(weekTasks.length)}
          helper={`${staff.length} staff aktif · Week ${currentWeek}`}
          icon={ClipboardList}
          tone="brand"
        />
        <MetricCard
          label="Selesai & Approved SPV"
          value={String(approvedCount)}
          helper={
            weekTasks.length
              ? `${Math.round((approvedCount / weekTasks.length) * 100)}% dari total tugas`
              : "Belum ada tugas minggu ini"
          }
          icon={BadgeCheck}
          tone="emerald"
        />
        <MetricCard
          label="Menunggu Review SPV"
          value={String(submittedCount)}
          helper="Tugas submitted yang perlu divalidasi"
          icon={Clock3}
          tone="amber"
        />
        <MetricCard
          label="Rata-Rata KPI"
          value={averageKpi.toFixed(1)}
          helper="Skor akhir KPI seluruh staff dalam scope"
          icon={Gauge}
          tone="violet"
        />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-12">
        <section className="card p-5 xl:col-span-8">
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <h2 className="text-sm font-bold text-ink-900">
                {user.role === "HOD"
                  ? "Perbandingan KPI Departemen"
                  : "Performa Anggota Tim"}
              </h2>
              <p className="mt-1 text-xs text-ink-400">
                {user.role === "HOD"
                  ? "Rata-rata skor KPI staff per departemen pada minggu berjalan."
                  : "Skor KPI staff berdasarkan tugas minggu berjalan."}
              </p>
            </div>
            <span className="pill bg-brand-50 text-brand-700 ring-brand-200">
              <TrendingUp className="h-3 w-3" />
              Week {currentWeek}
            </span>
          </div>

          {user.role === "HOD" ? (
            staff.length > 0 ? (
              <div className="space-y-5">
                {departmentPerformance.map((department) => {
                  const tone = kpiTone(department.score);
                  return (
                    <div key={department.id}>
                      <div className="mb-2 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <span className={`h-2.5 w-2.5 rounded-full ${department.color}`} />
                          <p className="text-sm font-semibold text-ink-800">
                            {department.name}
                          </p>
                          <span className="text-[10px] text-ink-400">
                            {department.staffCount} staff · {department.taskCount} tugas
                          </span>
                        </div>
                        <span className={`text-sm font-bold ${tone.text}`}>
                          {department.score.toFixed(1)}
                        </span>
                      </div>
                      <Progress
                        value={department.score}
                        barClassName={department.color}
                        className="h-2.5"
                      />
                    </div>
                  );
                })}
              </div>
            ) : (
              <EmptyState
                icon={Users}
                title="Belum ada data staff"
                description="Mulai tambahkan anggota tim di menu Manajemen User agar KPI departemen dapat dihitung."
              />
            )
          ) : rankedStaff.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {rankedStaff.map((member, index) => {
                const score = member.kpi?.finalScore ?? 0;
                const tone = kpiTone(score);
                return (
                  <div
                    key={member.id}
                    className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <span className="w-5 text-xs font-bold text-ink-300">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-3">
                        <p className="truncate text-sm font-semibold text-ink-800">
                          {member.name}
                        </p>
                        <span className={`text-sm font-bold ${tone.text}`}>
                          {score.toFixed(1)}
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-center gap-2">
                        <Progress
                          value={score}
                          barClassName={tone.bar}
                          className="h-1.5 flex-1"
                        />
                        <span className="w-24 truncate text-right text-[10px] text-ink-400">
                          {member.departmentName}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState
              icon={Users}
              title="Belum ada anggota tim"
              description="Mulai tambahkan anggota tim di menu Manajemen User agar performa dapat ditampilkan."
            />
          )}
        </section>

        <section className="card flex flex-col p-5 xl:col-span-4">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-ink-900">Antrean Review</h2>
              <p className="mt-1 text-xs text-ink-400">
                Menunggu validasi dan penilaian.
              </p>
            </div>
            <span className="flex h-8 min-w-8 items-center justify-center rounded-full bg-amber-50 px-2 text-xs font-bold text-amber-700 ring-1 ring-inset ring-amber-200">
              {submittedCount}
            </span>
          </div>

          {reviewQueue.length > 0 ? (
            <div className="flex-1 space-y-2.5">
              {reviewQueue.map((task) => (
                <Link
                  key={task.id}
                  href={`/tasks?status=submitted&search=${encodeURIComponent(task.assigneeName)}`}
                  className="group block rounded-xl border border-slate-100 bg-slate-50/60 p-3 transition hover:border-amber-200 hover:bg-amber-50/40"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="line-clamp-2 text-xs font-semibold leading-relaxed text-ink-800">
                      {task.title}
                    </p>
                    <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-300 group-hover:text-amber-600" />
                  </div>
                  <div className="mt-2 flex items-center gap-1.5 text-[10px] text-ink-400">
                    <span className="font-medium text-ink-600">
                      {task.assigneeName}
                    </span>
                    <span>·</span>
                    <span>{task.departmentName}</span>
                    <span>·</span>
                    <span>
                      {DAY_LABELS[task.dayOfWeek - 1]}, {formatDateShort(task.dueDate)}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="flex flex-1 items-center">
              <EmptyState
                icon={Inbox}
                title="Antrean bersih"
                description="Tidak ada tugas submitted yang menunggu review."
              />
            </div>
          )}

          <Link
            href="/tasks?status=submitted"
            className="btn-secondary mt-4 w-full py-2 text-xs"
          >
            Lihat semua antrean
          </Link>
        </section>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-12">
        <section className="card p-5 xl:col-span-7">
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              <h2 className="text-sm font-bold text-ink-900">
                Tugas Prioritas
              </h2>
              <p className="mt-1 text-xs text-ink-400">
                Tugas aktif dengan prioritas tertinggi minggu ini.
              </p>
            </div>
            <Link
              href="/tasks"
              className="text-xs font-semibold text-brand-600 hover:text-brand-700"
            >
              Semua tugas
            </Link>
          </div>

          {priorityTasks.length > 0 ? (
            <div className="space-y-2">
              {priorityTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex flex-col gap-2 rounded-xl border border-slate-100 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-ink-400 ring-1 ring-inset ring-slate-100">
                      {task.status === "todo" ? (
                        <ListTodo className="h-4 w-4" />
                      ) : task.status === "submitted" ? (
                        <Clock3 className="h-4 w-4" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-ink-800">
                        {task.title}
                      </p>
                      <p className="mt-1 text-[10px] text-ink-400">
                        {task.assigneeName} · {task.departmentName} ·{" "}
                        {formatDateShort(task.dueDate)}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5 pl-11 sm:pl-0">
                    <PriorityBadge priority={task.priority} />
                    <StatusBadge status={task.status} dot={false} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={CheckCircle2}
              title="Semua tugas beres"
              description="Tidak ada tugas aktif yang perlu diprioritaskan."
            />
          )}
        </section>

        <section className="card p-5 xl:col-span-5">
          <div className="mb-4">
            <h2 className="text-sm font-bold text-ink-900">
              Distribusi Status
            </h2>
            <p className="mt-1 text-xs text-ink-400">
              Komposisi pekerjaan tim pada minggu berjalan.
            </p>
          </div>

          <div className="mb-5 flex h-3 overflow-hidden rounded-full bg-slate-100">
            {statusCounts.map((item) =>
              item.count > 0 ? (
                <div
                  key={item.status}
                  className={statusBar[item.status]}
                  style={{
                    width: `${
                      weekTasks.length
                        ? (item.count / weekTasks.length) * 100
                        : 0
                    }%`,
                  }}
                  title={`${TASK_STATUS_LABELS[item.status]}: ${item.count}`}
                />
              ) : null,
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {statusCounts.map((item) => (
              <div
                key={item.status}
                className="rounded-xl border border-slate-100 bg-slate-50/60 p-3"
              >
                <div className="flex items-center gap-1.5">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${statusBar[item.status]}`}
                  />
                  <p className="text-[10px] font-semibold text-ink-500">
                    {TASK_STATUS_LABELS[item.status]}
                  </p>
                </div>
                <p className="mt-1 text-lg font-bold text-ink-900">
                  {item.count}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-4 rounded-xl bg-ink-950 p-4 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-400">
                  {user.role === "STAFF" ? "Skor KPI Anda" : "Rata-rata KPI Tim"}
                </p>
                <p className="mt-1 text-2xl font-bold">
                  {(user.role === "STAFF"
                    ? (kpiByStaff.get(user.id)?.finalScore ?? 0)
                    : averageKpi
                  ).toFixed(1)}
                  <span className="ml-1 text-xs font-medium text-ink-400">
                    / 100
                  </span>
                </p>
              </div>
              <Gauge className="h-8 w-8 text-brand-400" />
            </div>
            <p className="mt-2 text-[10px] leading-relaxed text-ink-400">
              50% completion · 30% on-time · 20% quality score
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
