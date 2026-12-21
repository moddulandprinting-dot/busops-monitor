import Link from "next/link";

import { PageHeader } from "@/components/page-header";
import { WeeklyBoard } from "@/components/weekly-board";
import { requireUser } from "@/lib/auth";
import {
  getAssignableUsers,
  getScopedDepartments,
  getTasks,
} from "@/lib/data";
import { getKpiDefinitions } from "@/lib/kpi-data";
import { DAY_LABELS, WEEK_OPTIONS } from "@/lib/constants";
import {
  formatDateShort,
  getDueDate,
  getWeekOfMonth,
  getWeekRangeLabel,
} from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function WeeklyPage({
  searchParams,
}: {
  searchParams: { week?: string | string[] };
}) {
  const user = await requireUser();
  const rawWeek = Array.isArray(searchParams.week)
    ? searchParams.week[0]
    : searchParams.week;
  const parsedWeek = Number(rawWeek);
  const week =
    Number.isInteger(parsedWeek) && parsedWeek >= 1 && parsedWeek <= 4
      ? parsedWeek
      : getWeekOfMonth();

  const [tasks, staff, departments, departmentKpis] = await Promise.all([
    getTasks(user, { week }),
    getAssignableUsers(user, { includeSelf: user.role === "SPV" }),
    getScopedDepartments(user),
    getKpiDefinitions("DEPARTMENT"),
  ]);

  const boardTasks = tasks.map((task) => ({
    id: task.id,
    title: task.title,
    description: task.description,
    status: task.status,
    priority: task.priority,
    assigneeId: task.assigneeId,
    assigneeName: task.assigneeName,
    creatorId: task.creatorId,
    departmentId: task.departmentId,
    departmentName: task.departmentName,
    week: task.week,
    dayOfWeek: task.dayOfWeek,
    dueDate: task.dueDate,
    notes: task.notes,
    evidenceUrl: task.evidenceUrl,
    qualityScore: task.qualityScore,
    onTime: task.onTime,
    feedback: task.feedback,
    kpiDefinitionId: task.kpiDefinitionId,
    kpiName: task.kpiName,
  }));

  const days = DAY_LABELS.map((label, index) => {
    const date = getDueDate(week, index + 1);
    return { label, date, short: formatDateShort(date) };
  });

  return (
    <div>
      <PageHeader
        eyebrow="Weekly Time Management"
        title="Weekly Board"
        description={`Matriks jadwal Senin–Sabtu untuk Week ${week} (${getWeekRangeLabel(week)}). SPV dan HOD dapat menambah tugas langsung pada sel hari anggota tim.`}
        action={
          <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
            {WEEK_OPTIONS.map((option) => (
              <Link
                key={option}
                href={`/weekly?week=${option}`}
                className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${
                  option === week
                    ? "bg-ink-950 text-white shadow-sm"
                    : "text-ink-500 hover:bg-slate-100 hover:text-ink-800"
                }`}
              >
                Week {option}
              </Link>
            ))}
          </div>
        }
      />

      <WeeklyBoard
        week={week}
        days={days}
        staff={staff}
        departments={departments.map((department) => ({
          id: department.id,
          name: department.name,
        }))}
        departmentKpis={departmentKpis.map((kpi) => ({
          id: kpi.id,
          name: kpi.name,
          department: kpi.department,
          pilar: kpi.pilar,
        }))}
        tasks={boardTasks}
        user={{ id: user.id, name: user.name, role: user.role }}
      />
    </div>
  );
}
