import {
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  FileText,
  Filter,
  Link2,
  RotateCcw,
  Search,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";

import { PageHeader } from "@/components/page-header";
import { ReviewButton } from "@/components/review-button";
import { Avatar } from "@/components/ui/avatar";
import { PriorityBadge, StatusBadge } from "@/components/ui/badges";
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
import { formatDate, formatDateShort, initials } from "@/lib/utils";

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
                {tasks.map((task) => (
                  <tr key={task.id} className="group hover:bg-slate-50/60">
                    <td className="table-cell max-w-[300px]">
                      <p className="font-semibold text-ink-800">{task.title}</p>
                      <p className="mt-0.5 line-clamp-1 text-[10px] text-ink-400">
                        {task.description ?? "Tanpa deskripsi"}
                      </p>
                      {task.proofLink || task.evidenceUrl ? (
                        <a
                          href={task.proofLink ?? task.evidenceUrl ?? "#"}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-semibold text-brand-600 hover:text-brand-700"
                        >
                          <Link2 className="h-3 w-3" />
                          Link bukti
                        </a>
                      ) : null}
                      {task.evidenceFileUrl ? (
                        <a
                          href={task.evidenceFileUrl}
                          download={task.evidenceFileName ?? "bukti-pekerjaan"}
                          className="mt-1.5 ml-3 inline-flex items-center gap-1 text-[10px] font-semibold text-brand-600 hover:text-brand-700"
                        >
                          <FileText className="h-3 w-3" />
                          File bukti
                        </a>
                      ) : null}
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center gap-2.5">
                        <Avatar
                          name={task.assigneeName}
                          initials={initials(task.assigneeName)}
                          size="sm"
                        />
                        <div>
                          <p className="text-xs font-semibold text-ink-800">
                            {task.assigneeName}
                          </p>
                          <p className="text-[10px] text-ink-400">
                            {task.departmentName}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="table-cell">
                      <p className="text-xs font-semibold text-ink-700">
                        Week {task.week} · {DAY_LABELS[task.dayOfWeek - 1]}
                      </p>
                      <p className="mt-0.5 text-[10px] text-ink-400">
                        Due {formatDateShort(task.dueDate)}
                      </p>
                    </td>
                    <td className="table-cell">
                      <StatusBadge status={task.status} />
                    </td>
                    <td className="table-cell">
                      <PriorityBadge priority={task.priority} />
                    </td>
                    <td className="table-cell">
                      {task.qualityScore !== null ? (
                        <div>
                          <p className="text-xs font-bold text-ink-800">
                            {task.qualityScore}
                            <span className="text-[10px] font-medium text-ink-400">
                              /100
                            </span>
                          </p>
                          <p
                            className={`mt-0.5 flex items-center gap-1 text-[10px] font-medium ${
                              task.onTime ? "text-emerald-600" : "text-rose-600"
                            }`}
                          >
                            <CheckCircle2 className="h-3 w-3" />
                            {task.onTime ? "On-time" : "Terlambat"}
                          </p>
                        </div>
                      ) : task.status === "submitted" ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-600">
                          <ShieldCheck className="h-3 w-3" />
                          Menunggu review
                        </span>
                      ) : (
                        <span className="text-[10px] text-ink-300">Belum direview</span>
                      )}
                    </td>
                    <td className="table-cell text-right">
                      {task.assigneeId === user.id ? (
                        task.status === "approved" ? (
                          <span className="pill bg-emerald-50 text-emerald-700 ring-emerald-200">
                            Approved
                          </span>
                        ) : (
                          <Link
                            href={`/weekly?week=${task.week}`}
                            className="btn-secondary px-3 py-1.5 text-[11px]"
                          >
                            Input Laporan
                          </Link>
                        )
                      ) : canReview &&
                        task.status === "submitted" &&
                        (user.role === "HOD" ||
                          task.assigneeRole !== "SPV") ? (
                        <ReviewButton
                          task={{
                            id: task.id,
                            title: task.title,
                            assigneeName: task.assigneeName,
                            departmentName: task.departmentName,
                            dueDate: formatDate(task.dueDate),
                            submittedLabel: formatDate(task.submittedAt),
                            evidenceUrl: task.proofLink ?? task.evidenceUrl,
                            evidenceFileUrl: task.evidenceFileUrl,
                            evidenceFileName: task.evidenceFileName,
                            notes: task.notes,
                            priority: task.priority,
                          }}
                        />
                      ) : (
                        <Link
                          href="/weekly"
                          className="text-[10px] font-semibold text-ink-400 hover:text-brand-600"
                        >
                          Lihat board
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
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
