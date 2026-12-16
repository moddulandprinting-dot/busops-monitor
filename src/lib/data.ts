import {
  and,
  asc,
  eq,
  ilike,
  inArray,
  or,
  sql,
  type SQL,
} from "drizzle-orm";

import { db } from "@/db";
import { departments, tasks, users } from "@/db/schema";
import { getScopedDepartmentIds } from "@/lib/access";
import type { SessionUser } from "@/lib/auth";
import type { TaskStatus } from "@/lib/constants";

export type TaskFilters = {
  week?: number;
  departmentId?: number;
  status?: TaskStatus;
  search?: string;
};

export type TaskWithPeople = {
  id: number;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: "low" | "medium" | "high";
  departmentId: number;
  departmentName: string;
  assigneeId: number;
  assigneeName: string;
  creatorId: number;
  week: number;
  dayOfWeek: number;
  dueDate: string;
  notes: string | null;
  evidenceUrl: string | null;
  submittedAt: Date | null;
  reviewedAt: Date | null;
  reviewerId: number | null;
  qualityScore: number | null;
  onTime: boolean | null;
  feedback: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export type StaffMember = {
  id: number;
  name: string;
  email: string;
  title: string | null;
  departmentId: number | null;
  departmentName: string | null;
};

export async function getTasks(
  user: SessionUser,
  filters: TaskFilters = {},
): Promise<TaskWithPeople[]> {
  const conditions: SQL[] = [];
  const departmentIds = await getScopedDepartmentIds(user);

  if (user.role === "STAFF") {
    conditions.push(eq(tasks.assigneeId, user.id));
  } else if (user.role === "SPV") {
    conditions.push(
      departmentIds.length > 0
        ? inArray(tasks.departmentId, departmentIds)
        : sql`false`,
    );
  }

  if (filters.week) conditions.push(eq(tasks.week, filters.week));
  if (filters.departmentId) {
    conditions.push(eq(tasks.departmentId, filters.departmentId));
  }
  if (filters.status) conditions.push(eq(tasks.status, filters.status));

  const search = filters.search?.trim();
  if (search) {
    conditions.push(
      or(
        ilike(users.name, `%${search}%`),
        ilike(tasks.title, `%${search}%`),
      ) as SQL,
    );
  }

  const rows = await db
    .select({
      id: tasks.id,
      title: tasks.title,
      description: tasks.description,
      status: tasks.status,
      priority: tasks.priority,
      departmentId: tasks.departmentId,
      departmentName: departments.name,
      assigneeId: tasks.assigneeId,
      assigneeName: users.name,
      creatorId: tasks.creatorId,
      week: tasks.week,
      dayOfWeek: tasks.dayOfWeek,
      dueDate: tasks.dueDate,
      notes: tasks.notes,
      evidenceUrl: tasks.evidenceUrl,
      submittedAt: tasks.submittedAt,
      reviewedAt: tasks.reviewedAt,
      reviewerId: tasks.reviewerId,
      qualityScore: tasks.qualityScore,
      onTime: tasks.onTime,
      feedback: tasks.feedback,
      createdAt: tasks.createdAt,
      updatedAt: tasks.updatedAt,
    })
    .from(tasks)
    .innerJoin(users, eq(tasks.assigneeId, users.id))
    .innerJoin(departments, eq(tasks.departmentId, departments.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(asc(tasks.dueDate), asc(tasks.id));

  return rows;
}

export async function getStaff(user: SessionUser): Promise<StaffMember[]> {
  if (user.role === "STAFF") {
    const [row] = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        title: users.title,
        departmentId: users.departmentId,
        departmentName: departments.name,
      })
      .from(users)
      .leftJoin(departments, eq(users.departmentId, departments.id))
      .where(eq(users.id, user.id))
      .limit(1);
    return row ? [row] : [];
  }

  const departmentIds = await getScopedDepartmentIds(user);
  if (departmentIds.length === 0) return [];

  return db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      title: users.title,
      departmentId: users.departmentId,
      departmentName: departments.name,
    })
    .from(users)
    .leftJoin(departments, eq(users.departmentId, departments.id))
    .where(
      and(
        eq(users.role, "STAFF"),
        inArray(users.departmentId, departmentIds),
      ),
    )
    .orderBy(asc(departments.name), asc(users.name));
}

export async function getScopedDepartments(user: SessionUser) {
  const departmentIds = await getScopedDepartmentIds(user);
  if (departmentIds.length === 0) return [];

  return db
    .select()
    .from(departments)
    .where(inArray(departments.id, departmentIds))
    .orderBy(asc(departments.name));
}
