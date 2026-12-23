"use client";

import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Filter,
} from "lucide-react";
import { useMemo, useState } from "react";

import {
  TASK_STATUS_LABELS,
  type TaskPriority,
  type TaskStatus,
} from "@/lib/constants";
import { cn, todayIsoDate } from "@/lib/utils";

export type CalendarTask = {
  id: number;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string;
  departmentId: number;
  departmentName: string;
  assigneeName: string;
  assigneeEntity: "AEI" | "EPIC" | null;
};

type DepartmentOption = { id: number; name: string };

const WEEKDAY_LABELS = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];

const statusDot: Record<TaskStatus, string> = {
  todo: "bg-slate-400",
  in_progress: "bg-blue-500",
  submitted: "bg-amber-500",
  approved: "bg-emerald-500",
  revision: "bg-rose-500",
};

const statusChip: Record<TaskStatus, string> = {
  todo: "bg-slate-50 text-slate-700 ring-slate-200",
  in_progress: "bg-blue-50 text-blue-700 ring-blue-200",
  submitted: "bg-amber-50 text-amber-700 ring-amber-200",
  approved: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  revision: "bg-rose-50 text-rose-700 ring-rose-200",
};

function parseMonth(value: string) {
  const [year, month] = value.split("-").map(Number);
  return { year, month };
}

function shiftMonth(value: string, delta: number): string {
  const { year, month } = parseMonth(value);
  const shifted = new Date(year, month - 1 + delta, 1);
  return `${shifted.getFullYear()}-${String(shifted.getMonth() + 1).padStart(2, "0")}`;
}

function monthLabel(value: string): string {
  const { year, month } = parseMonth(value);
  return new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, 1)));
}

export function WorkCalendar({
  tasks,
  departments,
  canFilterEntity,
  initialMonth,
}: {
  tasks: CalendarTask[];
  departments: DepartmentOption[];
  canFilterEntity: boolean;
  initialMonth: string;
}) {
  const [month, setMonth] = useState(initialMonth);
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [entityFilter, setEntityFilter] = useState("all");

  const today = todayIsoDate();

  const filteredTasks = useMemo(
    () =>
      tasks.filter((task) => {
        if (
          departmentFilter !== "all" &&
          String(task.departmentId) !== departmentFilter
        ) {
          return false;
        }
        if (entityFilter !== "all" && task.assigneeEntity !== entityFilter) {
          return false;
        }
        return true;
      }),
    [tasks, departmentFilter, entityFilter],
  );

  const monthTasks = useMemo(
    () => filteredTasks.filter((task) => task.dueDate.startsWith(month)),
    [filteredTasks, month],
  );

  const tasksByDate = useMemo(() => {
    const map = new Map<string, CalendarTask[]>();
    for (const task of monthTasks) {
      const list = map.get(task.dueDate) ?? [];
      list.push(task);
      map.set(task.dueDate, list);
    }
    return map;
  }, [monthTasks]);

  const statusCounts = useMemo(() => {
    const counts: Record<TaskStatus, number> = {
      todo: 0,
      in_progress: 0,
      submitted: 0,
      approved: 0,
      revision: 0,
    };
    for (const task of monthTasks) counts[task.status] += 1;
    return counts;
  }, [monthTasks]);

  const { year, month: monthNumber } = parseMonth(month);
  const daysInMonth = new Date(year, monthNumber, 0).getDate();
  const firstWeekday = (new Date(year, monthNumber - 1, 1).getDay() + 6) % 7;

  const cells: Array<number | null> = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  return (
    <section className="card overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-inset ring-brand-100">
            <CalendarDays className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-ink-900">
              Kalender Kerja Lintas Sub-Dept
            </h2>
            <p className="text-[11px] text-ink-400">
              Sinkron dari tugas Weekly Board (Staff, SPV, HOD).
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {departments.length > 0 ? (
            <div className="relative">
              <Filter className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
              <select
                value={departmentFilter}
                onChange={(event) => setDepartmentFilter(event.target.value)}
                className="h-8 rounded-lg border border-slate-200 bg-white pl-7 pr-2 text-[11px] font-semibold text-ink-600 outline-none transition focus:border-aei-teal focus:ring-2 focus:ring-aei-teal/10"
                aria-label="Filter sub-dept kalender"
              >
                <option value="all">Semua Sub-Dept</option>
                {departments.map((department) => (
                  <option key={department.id} value={department.id}>
                    {department.name}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          {canFilterEntity ? (
            <select
              value={entityFilter}
              onChange={(event) => setEntityFilter(event.target.value)}
              className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-[11px] font-semibold text-ink-600 outline-none transition focus:border-aei-teal focus:ring-2 focus:ring-aei-teal/10"
              aria-label="Filter entitas kalender"
            >
              <option value="all">Semua Entitas</option>
              <option value="AEI">AEI</option>
              <option value="EPIC">EPIC</option>
            </select>
          ) : null}

          <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-0.5">
            <button
              type="button"
              onClick={() => setMonth((value) => shiftMonth(value, -1))}
              className="rounded-md p-1.5 text-ink-500 transition hover:bg-slate-100"
              aria-label="Bulan sebelumnya"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setMonth(today.slice(0, 7))}
              className="rounded-md px-2 py-1 text-[11px] font-semibold text-ink-600 transition hover:bg-slate-100"
            >
              {monthLabel(month)}
            </button>
            <button
              type="button"
              onClick={() => setMonth((value) => shiftMonth(value, 1))}
              className="rounded-md p-1.5 text-ink-500 transition hover:bg-slate-100"
              aria-label="Bulan berikutnya"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 bg-slate-50/50 px-4 py-2.5 sm:px-5">
        <span className="text-[10px] font-bold uppercase tracking-wider text-ink-400">
          {monthTasks.length} tugas bulan ini
        </span>
        {(
          Object.keys(statusCounts) as TaskStatus[]
        ).map((status) =>
          statusCounts[status] > 0 ? (
            <span
              key={status}
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-semibold ring-1 ring-inset",
                statusChip[status],
              )}
            >
              <span className={cn("h-1.5 w-1.5 rounded-full", statusDot[status])} />
              {TASK_STATUS_LABELS[status]} {statusCounts[status]}
            </span>
          ) : null,
        )}
        {entityFilter !== "all" || departmentFilter !== "all" ? (
          <button
            type="button"
            onClick={() => {
              setDepartmentFilter("all");
              setEntityFilter("all");
            }}
            className="ml-auto text-[10px] font-semibold text-brand-600 hover:text-brand-700"
          >
            Reset filter
          </button>
        ) : null}
      </div>

      <div className="overflow-x-auto p-3 sm:p-4">
        <div className="min-w-[820px]">
          <div className="grid grid-cols-7 gap-1.5">
            {WEEKDAY_LABELS.map((label) => (
              <div
                key={label}
                className={cn(
                  "rounded-lg bg-slate-50 px-2 py-1.5 text-center text-[10px] font-bold uppercase tracking-wider",
                  label === "Minggu" ? "text-rose-400" : "text-ink-400",
                )}
              >
                {label}
              </div>
            ))}

            {cells.map((day, index) => {
              if (day === null) {
                return (
                  <div
                    key={`empty-${index}`}
                    className="min-h-[104px] rounded-lg bg-slate-50/40"
                  />
                );
              }

              const date = `${month}-${String(day).padStart(2, "0")}`;
              const dayTasks = tasksByDate.get(date) ?? [];
              const isToday = date === today;

              return (
                <div
                  key={date}
                  className={cn(
                    "min-h-[104px] rounded-lg border p-1.5",
                    isToday
                      ? "border-brand-300 bg-brand-50/40 ring-1 ring-inset ring-brand-200"
                      : "border-slate-100 bg-white",
                  )}
                >
                  <div className="flex items-center justify-between px-0.5">
                    <span
                      className={cn(
                        "text-[11px] font-bold",
                        isToday ? "text-brand-700" : "text-ink-500",
                      )}
                    >
                      {day}
                    </span>
                    {dayTasks.length > 0 ? (
                      <span className="rounded-full bg-slate-100 px-1.5 text-[9px] font-bold text-ink-500">
                        {dayTasks.length}
                      </span>
                    ) : null}
                  </div>

                  <div className="mt-1 space-y-1">
                    {dayTasks.slice(0, 3).map((task) => (
                      <div
                        key={task.id}
                        title={`${task.title} · ${task.assigneeName} · ${task.departmentName}`}
                        className={cn(
                          "flex items-start gap-1 rounded px-1 py-0.5 text-[9px] font-medium leading-snug ring-1 ring-inset",
                          statusChip[task.status],
                        )}
                      >
                        <span
                          className={cn(
                            "mt-[3px] h-1 w-1 shrink-0 rounded-full",
                            statusDot[task.status],
                          )}
                        />
                        <span className="line-clamp-2">{task.title}</span>
                      </div>
                    ))}
                    {dayTasks.length > 3 ? (
                      <p className="px-1 text-[8px] font-semibold text-ink-400">
                        +{dayTasks.length - 3} tugas lain
                      </p>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
