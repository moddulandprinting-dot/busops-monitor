import {
  AlertTriangle,
  ArrowUpRight,
  BadgeCheck,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Gauge,
  Inbox,
  ListTodo,
  Target,
  TrendingUp,
  Users,
} from "lucide-react";
import Link from "next/link";

import { PageHeader } from "@/components/page-header";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty-state";
import { Progress } from "@/components/ui/progress";
import {
  WorkCalendar,
  type CalendarTask,
} from "@/components/work-calendar";
import { requireUser } from "@/lib/auth";
import {
  DAY_LABELS,
  SUB_DEPARTMENT_NAMES,
  TASK_STATUSES,
  TASK_STATUS_LABELS,
  normalizeTaskPriority,
  type TaskStatus,
} from "@/lib/constants";
import {
  getAssignableUsers,
  getScopedDepartments,
  getStaff,
  getTasks,
} from "@/lib/data";
import { calculateKpi } from "@/lib/kpi";
import {
  formatPeriodLabel,
  getDepartmentScorecard,
  getScopedIndividualScorecards,
} from "@/lib/kpi-data";
import {
  DEADLINE_TONE_CLASSES,
  cn,
  currentPeriodMonth,
  formatDateShort,
  getDeadlineInfo,
  getWeekOfMonth,
  initials,
  todayIsoDate,
} from "@/lib/utils";

const statusBar: Record<TaskStatus, string> = {
  todo: "bg-slate-400",
  in_progress: "bg-blue-500",
  submitted: "bg-amber-500",
  approved: "bg-emerald-500",
  revision: "bg-rose-500",
};

const deadlineGroupTone: Record<string, string> = {
  overdue: "bg-rose-50 text-rose-700 ring-rose-200",
  today: "bg-amber-50 text-amber-700 ring-amber-200",
  tomorrow: "bg-slate-50 text-ink-600 ring-slate-200",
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

function Panel({
  title,
  description,
  action,
  children,
  className,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("card flex flex-col p-5", className)}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-ink-900">{title}</h2>
          {description ? (
            <p className="mt-1 text-xs text-ink-400">{description}</p>
          ) : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams?: { tab?: string | string[] };
}) {
  const user = await requireUser();
  const rawTab = Array.isArray(searchParams?.tab)
    ? searchParams?.tab[0]
    : searchParams?.tab;
  const activeTab = rawTab === "kalender" ? "kalender" : "ringkasan";
  const currentWeek = getWeekOfMonth();
  const periodMonth = currentPeriodMonth();

  const [
    allTasks,
    staff,
    departments,
    departmentScorecard,
    individualResult,
    teamMembers,
  ] = await Promise.all([
    // Lampiran Base64 tidak dirender di dashboard -> jangan dimuat.
    getTasks(user, {}, { includeAttachments: false }),
    getStaff(user, { includeAvatar: false }),
    getScopedDepartments(user),
    getDepartmentScorecard(periodMonth),
    getScopedIndividualScorecards(user, periodMonth),
    getAssignableUsers(user, { includeSelf: true, includeAvatar: false }),
  ]);

  // Satu query tugas dipakai ulang untuk minggu berjalan (sebelumnya dua
  // query penuh: per-minggu dan seluruh tugas).
  const weekTasks = allTasks.filter((task) => task.week === currentWeek);

  const individualScorecards = individualResult.scorecards;
  const departmentSummary = departmentScorecard.summary;

  const tasksByStaff = new Map<number, typeof weekTasks>();
  for (const task of weekTasks) {
    const list = tasksByStaff.get(task.assigneeId) ?? [];
    list.push(task);
    tasksByStaff.set(task.assigneeId, list);
  }

  const kpiByStaff = new Map(
    staff.map((member) => {
      const memberTasks = tasksByStaff.get(member.id) ?? [];
      return [
        member.id,
        calculateKpi(
          memberTasks.map((task) => ({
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
            (total, member) =>
              total + (kpiByStaff.get(member.id)?.finalScore ?? 0),
            0,
          ) /
            staff.length) *
            10,
        ) / 10;

  const selfKpi = calculateKpi(
    weekTasks
      .filter((task) => task.assigneeId === user.id)
      .map((task) => ({
        status: task.status,
        onTime: task.onTime,
        qualityScore: task.qualityScore,
      })),
  );

  const activeTasks = allTasks.filter((task) => task.status !== "approved");

  const deepWorkTasks = [...activeTasks]
    .filter((task) => normalizeTaskPriority(task.priority) === "deep")
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 6);

  const deadlineWarnings = [...activeTasks]
    .filter((task) => getDeadlineInfo(task.dueDate).days <= 1)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const deadlineGroups = [
    {
      key: "overdue",
      label: "Overdue",
      items: deadlineWarnings.filter(
        (task) => getDeadlineInfo(task.dueDate).days < 0,
      ),
    },
    {
      key: "today",
      label: "Jatuh tempo hari ini",
      items: deadlineWarnings.filter(
        (task) => getDeadlineInfo(task.dueDate).days === 0,
      ),
    },
    {
      key: "tomorrow",
      label: "Jatuh tempo besok",
      items: deadlineWarnings.filter(
        (task) => getDeadlineInfo(task.dueDate).days === 1,
      ),
    },
  ];

  const individualTop = [...individualScorecards]
    .sort((a, b) => b.summary.weightedScore - a.summary.weightedScore)
    .slice(0, 6);

  const memberTaskRows = teamMembers.map((member) => {
    const memberTasks = allTasks.filter(
      (task) => task.assigneeId === member.id,
    );
    const count = (status: TaskStatus) =>
      memberTasks.filter((task) => task.status === status).length;
    return {
      id: member.id,
      name: member.name,
      role: member.role,
      departmentName: member.departmentName,
      todo: count("todo"),
      inProgress: count("in_progress"),
      submitted: count("submitted"),
      approved: count("approved"),
      revision: count("revision"),
      total: memberTasks.length,
    };
  });

  const reviewQueue = weekTasks
    .filter((task) => task.status === "submitted")
    .slice(0, 4);

  const subDeptOrder = (name: string) => {
    const index = SUB_DEPARTMENT_NAMES.indexOf(
      name as (typeof SUB_DEPARTMENT_NAMES)[number],
    );
    return index === -1 ? SUB_DEPARTMENT_NAMES.length : index;
  };

  const departmentPerformance = [...departments]
    .sort((a, b) => subDeptOrder(a.name) - subDeptOrder(b.name))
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

  const calendarTasks: CalendarTask[] = allTasks.map((task) => ({
    id: task.id,
    title: task.title,
    status: task.status,
    priority: task.priority,
    dueDate: task.dueDate,
    departmentId: task.departmentId,
    departmentName: task.departmentName,
    assigneeName: task.assigneeName,
    assigneeEntity: task.assigneeEntity,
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
            ? "Ringkasan performa seluruh Sub-Dept di bawah Dept. Business Operation, antrean validasi, dan prioritas minggu ini."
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

      <div className="mb-5 flex w-fit items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
        {[
          { key: "ringkasan", label: "Ringkasan", href: "/dashboard" },
          {
            key: "kalender",
            label: "Kalender Kerja",
            href: "/dashboard?tab=kalender",
          },
        ].map((tab) => (
          <Link
            key={tab.key}
            href={tab.href}
            className={cn(
              "rounded-lg px-4 py-2 text-xs font-semibold transition",
              activeTab === tab.key
                ? "bg-ink-950 text-white shadow-sm"
                : "text-ink-500 hover:bg-slate-100 hover:text-ink-800",
            )}
          >
            {tab.label}
          </Link>
        ))}
      </div>

      {activeTab === "kalender" ? (
        <WorkCalendar
          tasks={calendarTasks}
          departments={departments.map((department) => ({
            id: department.id,
            name: department.name,
          }))}
          canFilterEntity={user.role === "HOD"}
          initialMonth={todayIsoDate().slice(0, 7)}
        />
      ) : (
        <div className="space-y-5">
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

          <div className="grid gap-5 xl:grid-cols-12">
            <Panel
              title="Rangkuman KPI Department"
              description={`Bulan berjalan · ${formatPeriodLabel(periodMonth)}`}
              action={
                <Link
                  href="/kpi-department"
                  className="text-[10px] font-semibold text-brand-600 hover:text-brand-700"
                >
                  Buka KPI
                </Link>
              }
              className="xl:col-span-4"
            >
              <div className="rounded-xl bg-aei-navy p-4 text-white">
                <div className="flex items-center justify-between">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-300">
                    Weighted Score
                  </p>
                  <Target className="h-4 w-4 text-brand-300" />
                </div>
                <p className="mt-1 text-3xl font-bold">
                  {departmentSummary.weightedScore.toFixed(1)}
                  <span className="ml-1 text-xs font-medium text-ink-300">
                    / 100
                  </span>
                </p>
                <Progress
                  value={departmentSummary.weightedScore}
                  className="mt-2 h-1.5 bg-white/10"
                  barClassName="bg-brand-400"
                />
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-3">
                  <p className="text-[9px] font-bold uppercase tracking-wide text-emerald-600">
                    On Target
                  </p>
                  <p className="mt-0.5 text-xl font-bold text-emerald-700">
                    {departmentSummary.counts.onTarget}
                  </p>
                </div>
                <div className="rounded-xl border border-rose-100 bg-rose-50 p-3">
                  <p className="text-[9px] font-bold uppercase tracking-wide text-rose-600">
                    Off Target
                  </p>
                  <p className="mt-0.5 text-xl font-bold text-rose-700">
                    {departmentSummary.counts.offTarget}
                  </p>
                </div>
              </div>
              <p className="mt-3 text-[10px] leading-relaxed text-ink-400">
                Coverage validasi {departmentSummary.coverage.toFixed(0)}% ·{" "}
                {departmentSummary.counts.empty} KPI belum diisi
              </p>
            </Panel>

            <Panel
              title="Rangkuman KPI Individu"
              description="Skor tertimbang per anggota sesuai scope role."
              action={
                <Link
                  href="/kpi"
                  className="text-[10px] font-semibold text-brand-600 hover:text-brand-700"
                >
                  Semua
                </Link>
              }
              className="xl:col-span-4"
            >
              {individualTop.length > 0 ? (
                <div className="space-y-2.5">
                  {individualTop.map((scorecard) => {
                    const tone = kpiTone(scorecard.summary.weightedScore);
                    return (
                      <div
                        key={scorecard.user.id}
                        className="flex items-center gap-2.5"
                      >
                        <Avatar
                          name={scorecard.user.name}
                          initials={initials(scorecard.user.name)}
                          src={scorecard.user.avatarUrl}
                          size="sm"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-[11px] font-semibold text-ink-800">
                              {scorecard.user.name}
                            </p>
                            <span
                              className={cn(
                                "text-[11px] font-bold",
                                tone.text,
                              )}
                            >
                              {scorecard.summary.weightedScore.toFixed(1)}
                            </span>
                          </div>
                          <div className="mt-1 flex items-center gap-2">
                            <Progress
                              value={scorecard.summary.weightedScore}
                              barClassName={tone.bar}
                              className="h-1 flex-1"
                            />
                            <span className="w-14 truncate text-right text-[9px] text-ink-400">
                              {scorecard.user.role}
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
                  title="Belum ada scorecard"
                  description="Pastikan user aktif dan terpetakan ke grup KPI."
                />
              )}
            </Panel>

            <Panel
              title="Antrean Review"
              description="Menunggu validasi dan penilaian."
              action={
                <span className="flex h-8 min-w-8 items-center justify-center rounded-full bg-amber-50 px-2 text-xs font-bold text-amber-700 ring-1 ring-inset ring-amber-200">
                  {submittedCount}
                </span>
              }
              className="xl:col-span-4"
            >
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
                          {DAY_LABELS[task.dayOfWeek - 1]},{" "}
                          {formatDateShort(task.dueDate)}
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
            </Panel>
          </div>

          <div className="grid gap-5 xl:grid-cols-12">
            <Panel
              title="Tugas Prioritas (Deep Work)"
              description="Tugas aktif Deep Work lintas minggu."
              action={
                <span className="pill bg-aei-navy/10 text-aei-navy ring-aei-navy/20">
                  {deepWorkTasks.length}
                </span>
              }
              className="xl:col-span-4"
            >
              {deepWorkTasks.length > 0 ? (
                <div className="space-y-2">
                  {deepWorkTasks.map((task) => {
                    const deadline = getDeadlineInfo(task.dueDate);
                    return (
                      <Link
                        key={task.id}
                        href={`/weekly?week=${task.week}`}
                        className="flex items-start gap-2.5 rounded-xl border border-slate-100 p-2.5 transition hover:border-aei-navy/20 hover:bg-aei-navy/[0.03]"
                      >
                        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-aei-navy/10 text-aei-navy ring-1 ring-inset ring-aei-navy/10">
                          <ListTodo className="h-3.5 w-3.5" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="line-clamp-1 text-[11px] font-semibold text-ink-800">
                            {task.title}
                          </span>
                          <span className="mt-0.5 block truncate text-[9px] text-ink-400">
                            {task.assigneeName} · {task.departmentName}
                          </span>
                        </span>
                        <span
                          className={cn(
                            "shrink-0 rounded-full px-1.5 py-0.5 text-[8px] font-bold ring-1 ring-inset",
                            DEADLINE_TONE_CLASSES[deadline.tone],
                          )}
                        >
                          {formatDateShort(task.dueDate)}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              ) : (
                <EmptyState
                  icon={CheckCircle2}
                  title="Tidak ada tugas Deep Work"
                  description="Semua tugas Deep Work sudah selesai atau belum ada yang dibuat."
                />
              )}
            </Panel>

            <Panel
              title="Warning Deadline"
              description="Jatuh tempo hari ini, besok, atau sudah overdue."
              action={
                <span className="pill bg-amber-50 text-amber-700 ring-amber-200">
                  <AlertTriangle className="h-3 w-3" />
                  {deadlineWarnings.length}
                </span>
              }
              className="xl:col-span-4"
            >
              <div className="space-y-4">
                {deadlineGroups.map((group) => (
                  <div key={group.key}>
                    <div className="mb-1.5 flex items-center gap-2">
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide ring-1 ring-inset",
                          deadlineGroupTone[group.key],
                        )}
                      >
                        {group.label}
                      </span>
                      <span className="text-[9px] text-ink-400">
                        {group.items.length} tugas
                      </span>
                    </div>
                    {group.items.length > 0 ? (
                      <ul className="space-y-1">
                        {group.items.slice(0, 3).map((task) => (
                          <li key={task.id}>
                            <Link
                              href={`/tasks?week=${task.week}`}
                              className="flex items-center justify-between gap-2 rounded-lg bg-slate-50/70 px-2.5 py-1.5 text-[10px] transition hover:bg-slate-100"
                            >
                              <span className="min-w-0 truncate font-medium text-ink-700">
                                {task.title}
                              </span>
                              <span className="shrink-0 text-[9px] text-ink-400">
                                {task.assigneeName}
                              </span>
                            </Link>
                          </li>
                        ))}
                        {group.items.length > 3 ? (
                          <li className="px-2.5 text-[9px] font-semibold text-ink-400">
                            +{group.items.length - 3} tugas lainnya
                          </li>
                        ) : null}
                      </ul>
                    ) : (
                      <p className="px-1 text-[9px] text-ink-300">
                        Tidak ada tugas.
                      </p>
                    )}
                  </div>
                ))}
              </div>
              <Link
                href="/tasks"
                className="btn-secondary mt-4 w-full py-2 text-xs"
              >
                <CalendarDays className="h-3.5 w-3.5" />
                Buka daftar tugas
              </Link>
            </Panel>

            <Panel
              title="Detail Task Individu"
              description="Jumlah tugas per anggota tim, klik untuk detail."
              className="xl:col-span-4"
            >
              {memberTaskRows.length > 0 ? (
                <div className="max-h-[320px] space-y-2 overflow-y-auto pr-1">
                  {memberTaskRows.map((member) => (
                    <div
                      key={member.id}
                      className="rounded-xl border border-slate-100 p-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-[11px] font-semibold text-ink-800">
                            {member.name}
                          </p>
                          <p className="truncate text-[9px] text-ink-400">
                            {member.role} · {member.departmentName ?? "-"}
                          </p>
                        </div>
                        <Link
                          href={`/tasks?search=${encodeURIComponent(member.name)}`}
                          className="shrink-0 text-[9px] font-semibold text-brand-600 hover:text-brand-700"
                        >
                          Detail
                        </Link>
                      </div>
                      <div className="mt-1.5 grid grid-cols-4 gap-1">
                        {[
                          {
                            label: "To Do",
                            value: member.todo,
                            className: "bg-slate-50 text-slate-700",
                          },
                          {
                            label: "Progress",
                            value: member.inProgress,
                            className: "bg-blue-50 text-blue-700",
                          },
                          {
                            label: "Submitted",
                            value: member.submitted,
                            className: "bg-amber-50 text-amber-700",
                          },
                          {
                            label: "Approved",
                            value: member.approved,
                            className: "bg-emerald-50 text-emerald-700",
                          },
                        ].map((item) => (
                          <div
                            key={item.label}
                            className={cn(
                              "rounded-lg px-1.5 py-1 text-center",
                              item.className,
                            )}
                          >
                            <p className="text-[11px] font-bold">{item.value}</p>
                            <p className="text-[8px] font-semibold uppercase tracking-wide opacity-80">
                              {item.label}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={Users}
                  title="Belum ada anggota tim"
                  description="Tambahkan user di Manajemen User untuk melihat rincian tugas."
                />
              )}
            </Panel>
          </div>

          <div className="grid gap-5 xl:grid-cols-12">
            <section className="card p-5 xl:col-span-8">
              <div className="mb-5 flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-sm font-bold text-ink-900">
                    {user.role === "HOD"
                      ? "Perbandingan KPI Sub-Dept"
                      : "Performa Anggota Tim"}
                  </h2>
                  <p className="mt-1 text-xs text-ink-400">
                    {user.role === "HOD"
                      ? "Rata-rata skor KPI staff per Sub-Dept pada minggu berjalan."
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
                              <span
                                className={`h-2.5 w-2.5 rounded-full ${department.color}`}
                              />
                              <p className="text-sm font-semibold text-ink-800">
                                {department.name}
                              </p>
                              <span className="text-[10px] text-ink-400">
                                {department.staffCount} staff ·{" "}
                                {department.taskCount} tugas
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
                    description="Mulai tambahkan anggota tim di menu Manajemen User agar KPI Sub-Dept dapat dihitung."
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

            <section className="card p-5 xl:col-span-4">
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
                      {user.role === "STAFF"
                        ? "Skor KPI Anda"
                        : user.role === "SPV"
                          ? "Skor KPI Anda"
                          : "Rata-rata KPI Tim"}
                    </p>
                    <p className="mt-1 text-2xl font-bold">
                      {(user.role === "HOD"
                        ? averageKpi
                        : selfKpi.finalScore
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
      )}
    </div>
  );
}
