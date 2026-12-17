import { and, asc, eq, inArray, lt, ne, or, sql, type SQL } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { departments, tasks, users } from "@/db/schema";
import { getScopedDepartmentIds } from "@/lib/access";
import { getCurrentUser } from "@/lib/auth";
import type { TaskStatus } from "@/lib/constants";

export const dynamic = "force-dynamic";

export type NotificationReason =
  | "submitted"
  | "overdue"
  | "todo"
  | "in_progress"
  | "revision";

export type NotificationItem = {
  id: string;
  taskId: number;
  title: string;
  reason: NotificationReason;
  message: string;
  status: TaskStatus;
  assigneeName: string;
  departmentName: string;
  dueDate: string;
  week: number;
  dayOfWeek: number;
  overdue: boolean;
  href: string;
};

const REASON_LABELS: Record<NotificationReason, string> = {
  submitted: "Menunggu review & validasi",
  overdue: "Melewati tenggat",
  todo: "Tugas baru ditugaskan",
  in_progress: "Sedang berjalan",
  revision: "Dikembalikan untuk revisi",
};

function todayString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function hrefFor(
  reason: NotificationReason,
  week: number,
): string {
  switch (reason) {
    case "submitted":
      return "/tasks?status=submitted";
    case "revision":
      return "/tasks?status=revision";
    case "todo":
    case "in_progress":
      return `/weekly?week=${week}`;
    case "overdue":
    default:
      return `/tasks?week=${week}`;
  }
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
  }

  const today = todayString();

  const isOverdue = and(
    lt(tasks.dueDate, today),
    ne(tasks.status, "approved"),
  );

  const personalCondition = or(
    inArray(tasks.status, ["todo", "in_progress", "revision"]),
    isOverdue,
  );

  let conditions: SQL | undefined;

  if (user.role === "HOD") {
    const departmentIds = await getScopedDepartmentIds(user);
    if (departmentIds.length === 0) {
      return NextResponse.json({ count: 0, items: [] });
    }
    conditions = and(
      inArray(tasks.departmentId, departmentIds),
      or(eq(tasks.status, "submitted"), isOverdue),
    );
  } else if (user.role === "SPV") {
    const departmentIds = await getScopedDepartmentIds(user);

    // Tugas personal SPV dari HOD (baru ditugaskan / revisi / overdue).
    const ownTasks = and(eq(tasks.assigneeId, user.id), personalCondition);

    // Tugas tim staff pada departemen yang dikelola SPV.
    const teamTasks =
      departmentIds.length > 0
        ? and(
            inArray(tasks.departmentId, departmentIds),
            ne(tasks.assigneeId, user.id),
            or(eq(tasks.status, "submitted"), isOverdue),
          )
        : undefined;

    conditions = teamTasks ? or(ownTasks, teamTasks) : ownTasks;
  } else {
    conditions = and(eq(tasks.assigneeId, user.id), personalCondition);
  }

  const [rows, countRows] = await Promise.all([
    db
      .select({
        id: tasks.id,
        title: tasks.title,
        status: tasks.status,
        dueDate: tasks.dueDate,
        week: tasks.week,
        dayOfWeek: tasks.dayOfWeek,
        assigneeId: tasks.assigneeId,
        assigneeName: users.name,
        departmentName: departments.name,
      })
      .from(tasks)
      .innerJoin(users, eq(tasks.assigneeId, users.id))
      .innerJoin(departments, eq(tasks.departmentId, departments.id))
      .where(conditions)
      .orderBy(asc(tasks.dueDate), asc(tasks.id))
      .limit(25),
    db
      .select({ total: sql<number>`count(*)::int` })
      .from(tasks)
      .where(conditions),
  ]);

  const items: NotificationItem[] = rows.map((row) => {
    const isOwnTask = row.assigneeId === user.id;
    const overdue = row.dueDate < today && row.status !== "approved";

    let reason: NotificationReason;
    if (isOwnTask) {
      if (row.status === "revision") {
        reason = "revision";
      } else if (overdue) {
        reason = "overdue";
      } else if (row.status === "in_progress") {
        reason = "in_progress";
      } else {
        reason = "todo";
      }
    } else if (row.status === "submitted") {
      reason = "submitted";
    } else {
      reason = "overdue";
    }

    return {
      id: `${row.id}-${reason}`,
      taskId: row.id,
      title: row.title,
      reason,
      message: REASON_LABELS[reason],
      status: row.status,
      assigneeName: row.assigneeName,
      departmentName: row.departmentName,
      dueDate: row.dueDate,
      week: row.week,
      dayOfWeek: row.dayOfWeek,
      overdue,
      href: hrefFor(reason, row.week),
    };
  });

  return NextResponse.json({
    count: countRows[0]?.total ?? items.length,
    items,
  });
}
