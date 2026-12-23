import {
  CalendarDays,
  ClipboardList,
  Filter,
  RotateCcw,
  Search,
} from "lucide-react";
import Link from "next/link";

import { PageHeader } from "@/components/page-header";
import { TaskTableRow } from "@/components/task-table-row";
import { EmptyState } from "@/components/ui/empty-state";
import { isManager, requireUser } from "@/lib/auth";
import { getScopedDepartments, getTasks } from "@/lib/data";
import {
  DAY_LABELS,
  TASK_PRIORITIES,
  TASK_PRIORITY_LABELS,
  TASK_STATUSES,
  TASK_STATUS_LABELS,
  WEEK_OPTIONS,
  type TaskPriority,
  type TaskStatus,
} from "@/lib/constants";
import { formatDate, formatDateShort } from "@/lib/utils";

export const dynamic = "force-dynamic";

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export default async function TasksPage({
  searchParams,
}: {
  searchParams: {
    week?: string | string[];
    department?: string | string[];
    status?: string | string[];
    priority?: string | string[];
    search?: string | string[];
  };
}) {
  const user = await requireUser();

  const weekValue = Number(first(searchParams.week));
  const week =
    Number.isInteger(weekValue) && weekValue >= 1 && weekValue <= 4
      ? weekValue
      : undefined;
  const departmentValue = Number(first(searchParams.department));
  const departmentId = Number.isInteger(departmentValue)
    ? departmentValue
    : undefined;
  const statusValue = first(searchParams.status);
  const status = (TASK_STATUSES as readonly string[]).includes(statusValue)
    ? (statusValue as TaskStatus)
    : undefined;
  const priorityValue = first(searchParams.priority);
  const priority = (TASK_PRIORITIES as readonly string[]).includes(
    priorityValue,
  )
    ? (priorityValue as TaskPriority)
    : undefined;
  const search = first(searchParams.search).trim() || undefined;

  const [tasks, departments] = await Promise.all([
    getTasks(user, { week, departmentId, status, priority, search }),
    getScopedDepartments(user),
  ]);

  const canReview = isManager(user);
  const hasFilters = Boolean(
    week || departmentId || status || priority || search,
  );

  return (
    <div>
      <PageHeader
        eyebrow="Task Management"
        title="Daftar Tugas & Validasi"
        description="Telusuri seluruh tugas, filter berdasarkan minggu, Sub-Dept, atau prioritas, dan lakukan validasi untuk laporan yang sudah submitted."
        action={
          <Link href="/weekly" className="btn-secondary">
            <CalendarDays className="h-4 w-4" />
            Weekly Board
          </Link>
        }
      />

      <section className="card mb-5 p-4 sm:p-5">
        <div className="mb-3 flex items-center gap-2">
          <Filter className="h-4 w-4 text-ink-400" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-ink-500">
            Filter tugas
          </h2>
        </div>

        <form
          action="/tasks"
          method="get"
          className="grid gap-3 md:grid-cols-2 xl:grid-cols-[120px_170px_150px_150px_1fr_auto]"
        >
          <div>
            <label htmlFor="filter-week" className="field-label">
              Minggu
            </label>
            <select
              id="filter-week"
              name="week"
              defaultValue={week ? String(week) : ""}
              className="select"
            >
              <option value="">Semua minggu</option>
              {WEEK_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  Week {option}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-department" className="field-label">
              Sub-Dept
            </label>
            <select
              id="filter-department"
              name="department"
              defaultValue={departmentId ? String(departmentId) : ""}
              className="select"
            >
              <option value="">Semua Sub-Dept</option>
              {departments.map((department) => (
                <option key={department.id} value={department.id}>
                  {department.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-priority" className="field-label">
              Prioritas
            </label>
            <select
              id="filter-priority"
              name="priority"
              defaultValue={priority ?? ""}
              className="select"
            >
              <option value="">Semua prioritas</option>
              {TASK_PRIORITIES.map((item) => (
                <option key={item} value={item}>
                  {TASK_PRIORITY_LABELS[item]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-status" className="field-label">
              Status
            </label>
            <select
              id="filter-status"
              name="status"
              defaultValue={status ?? ""}
              className="select"
            >
              <option value="">Semua status</option>
              {TASK_STATUSES.map((item) => (
                <option key={item} value={item}>
                  {TASK_STATUS_LABELS[item]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-search" className="field-label">
              Pencarian
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
              <input
                id="filter-search"
                name="search"
                defaultValue={search ?? ""}
                placeholder="Cari nama staff atau judul tugas..."
                className="input pl-10"
              />
            </div>
          </div>

          <div className="flex items-end gap-2">
            <button type="submit" className="btn-primary flex-1 xl:flex-none">
              <Search className="h-4 w-4" />
              Terapkan
            </button>
            <Link href="/tasks" className="btn-secondary px-3" title="Reset filter">
              <RotateCcw className="h-4 w-4" />
            </Link>
          </div>
        </form>
      </section>

      <section className="card overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-5">
          <div className="flex items-center gap-2">
            <ClipboardList className="h-4 w-4 text-ink-400" />
            <h2 className="text-sm font-bold text-ink-900">Semua tugas</h2>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-ink-500">
              {tasks.length}
            </span>
          </div>
          <div className="flex items-center gap-2 text-[10px] text-ink-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Scope akses mengikuti role Anda
          </div>
        </div>

        {tasks.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1080px]">
              <thead className="border-b border-slate-100 bg-slate-50/60">
                <tr>
                  <th className="table-head">Tugas</th>
                  <th className="table-head">Staff</th>
                  <th className="table-head">Jadwal</th>
                  <th className="table-head">Status</th>
                  <th className="table-head">Prioritas</th>
                  <th className="table-head">Review</th>
                  <th className="table-head text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tasks.map((task) => {
                  const isAssignee = task.assigneeId === user.id;
                  const reviewEligible =
                    canReview &&
                    task.status === "submitted" &&
                    (user.role === "HOD" || task.assigneeRole !== "SPV");

                  return (
                    <TaskTableRow
                      key={task.id}
                      task={{
                        id: task.id,
                        title: task.title,
                        description: task.description,
                        proofLink: task.proofLink,
                        evidenceUrl: task.evidenceUrl,
                        evidenceFileUrl: task.evidenceFileUrl,
                        evidenceFileName: task.evidenceFileName,
                        assigneeName: task.assigneeName,
                        departmentName: task.departmentName,
                        week: task.week,
                        dayLabel: DAY_LABELS[task.dayOfWeek - 1],
                        dueDateShort: formatDateShort(task.dueDate),
                        status: task.status,
                        priority: task.priority,
                        qualityScore: task.qualityScore,
                        onTime: task.onTime,
                      }}
                      isAssignee={isAssignee}
                      reviewTask={
                        !isAssignee && reviewEligible
                          ? {
                              id: task.id,
                              title: task.title,
                              assigneeName: task.assigneeName,
                              departmentName: task.departmentName,
                              dueDate: formatDate(task.dueDate),
                              submittedLabel: formatDate(task.submittedAt),
                              evidenceUrl:
                                task.proofLink ?? task.evidenceUrl,
                              evidenceFileUrl: task.evidenceFileUrl,
                              evidenceFileName: task.evidenceFileName,
                              notes: task.notes,
                              priority: task.priority,
                            }
                          : null
                      }
                    />
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-5">
            <EmptyState
              icon={ClipboardList}
              title={hasFilters ? "Tidak ada tugas yang cocok" : "Belum ada tugas"}
              description={
                hasFilters
                  ? "Coba ubah kombinasi filter atau reset pencarian untuk melihat tugas lainnya."
                  : "Tambahkan tugas pertama dari Weekly Board agar mulai terlihat di sini."
              }
            />
          </div>
        )}
      </section>
    </div>
  );
}
