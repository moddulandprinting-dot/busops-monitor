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
import { departments, kpiDefinitions, spvDepartments, tasks, users } from "@/db/schema";
import { getScopedDepartmentIds } from "@/lib/access";
import type { SessionUser } from "@/lib/auth";
import {
  normalizeTaskPriority,
  type BusinessEntity,
  type Role,
  type TaskPriority,
  type TaskStatus,
} from "@/lib/constants";

export type TaskFilters = {
  week?: number;
  departmentId?: number;
  status?: TaskStatus;
  priority?: TaskPriority;
  search?: string;
};

export type TaskQueryOptions = {
  /**
   * Set false untuk tidak memuat kolom lampiran Base64 (evidence_file_url,
   * review_attachment_url) ketika isinya tidak dirender - misalnya pada
   * ringkasan dashboard - agar TTFB tetap ringan.
   */
  includeAttachments?: boolean;
};

export type TaskWithPeople = {
  id: number;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  departmentId: number;
  departmentName: string;
  assigneeId: number;
  assigneeName: string;
  assigneeRole: Role;
  assigneeEntity: BusinessEntity | null;
  creatorId: number;
  week: number;
  dayOfWeek: number;
  dueDate: string;
  notes: string | null;
  evidenceUrl: string | null;
  proofLink: string | null;
  evidenceFileName: string | null;
  evidenceFileUrl: string | null;
  reviewAttachmentName: string | null;
  reviewAttachmentUrl: string | null;
  submittedAt: Date | null;
  reviewedAt: Date | null;
  reviewerId: number | null;
  qualityScore: number | null;
  onTime: boolean | null;
  feedback: string | null;
  kpiDefinitionId: number | null;
  kpiName: string | null;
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
  avatarUrl: string | null;
};

export async function getTasks(
  user: SessionUser,
  filters: TaskFilters = {},
  options: TaskQueryOptions = {},
): Promise<TaskWithPeople[]> {
  const conditions: SQL[] = [];
  const departmentIds = await getScopedDepartmentIds(user);
  const includeAttachments = options.includeAttachments !== false;

  if (user.role === "STAFF") {
    conditions.push(eq(tasks.assigneeId, user.id));
  } else if (user.role === "SPV") {
    // SPV melihat tugas tim pada departemen yang dikelola, plus tugas miliknya
    // sendiri yang dibuat oleh HOD (meskipun di luar pemetaan departemen).
    conditions.push(
      departmentIds.length > 0
        ? (or(
            inArray(tasks.departmentId, departmentIds),
            eq(tasks.assigneeId, user.id),
          ) as SQL)
        : eq(tasks.assigneeId, user.id),
    );
  }

  if (filters.week) conditions.push(eq(tasks.week, filters.week));
  if (filters.departmentId) {
    conditions.push(eq(tasks.departmentId, filters.departmentId));
  }
  if (filters.status) conditions.push(eq(tasks.status, filters.status));
  if (filters.priority === "deep") {
    // Termasuk nilai lama "high" agar data lama tetap tampil sebagai Deep Work.
    conditions.push(sql`${tasks.priority} in ('deep', 'high')`);
  } else if (filters.priority === "batch") {
    conditions.push(sql`${tasks.priority} in ('batch', 'medium', 'low')`);
  }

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
      assigneeRole: users.role,
      assigneeEntity: users.entity,
      creatorId: tasks.creatorId,
      week: tasks.week,
      dayOfWeek: tasks.dayOfWeek,
      dueDate: tasks.dueDate,
      notes: tasks.notes,
      evidenceUrl: tasks.evidenceUrl,
      proofLink: tasks.proofLink,
      evidenceFileName: tasks.evidenceFileName,
      evidenceFileUrl: includeAttachments
        ? tasks.evidenceFileUrl
        : sql<string | null>`null`,
      reviewAttachmentName: tasks.reviewAttachmentName,
      reviewAttachmentUrl: includeAttachments
        ? tasks.reviewAttachmentUrl
        : sql<string | null>`null`,
      submittedAt: tasks.submittedAt,
      reviewedAt: tasks.reviewedAt,
      reviewerId: tasks.reviewerId,
      qualityScore: tasks.qualityScore,
      onTime: tasks.onTime,
      feedback: tasks.feedback,
      kpiDefinitionId: tasks.kpiDefinitionId,
      kpiName: kpiDefinitions.name,
      createdAt: tasks.createdAt,
      updatedAt: tasks.updatedAt,
    })
    .from(tasks)
    .innerJoin(users, eq(tasks.assigneeId, users.id))
    .innerJoin(departments, eq(tasks.departmentId, departments.id))
    .leftJoin(kpiDefinitions, eq(tasks.kpiDefinitionId, kpiDefinitions.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(asc(tasks.dueDate), asc(tasks.id));

  return rows.map((row) => ({
    ...row,
    priority: normalizeTaskPriority(row.priority),
  }));
}

function staffColumns(includeAvatar: boolean) {
  return {
    id: users.id,
    name: users.name,
    email: users.email,
    title: users.title,
    departmentId: users.departmentId,
    departmentName: departments.name,
    avatarUrl: includeAvatar ? users.avatarUrl : sql<string | null>`null`,
  };
}

export async function getStaff(
  user: SessionUser,
  options: { includeAvatar?: boolean } = {},
): Promise<StaffMember[]> {
  const includeAvatar = options.includeAvatar !== false;

  if (user.role === "STAFF") {
    const [row] = await db
      .select(staffColumns(includeAvatar))
      .from(users)
      .leftJoin(departments, eq(users.departmentId, departments.id))
      .where(eq(users.id, user.id))
      .limit(1);
    return row ? [row] : [];
  }

  const departmentIds = await getScopedDepartmentIds(user);
  if (departmentIds.length === 0) return [];

  return db
    .select(staffColumns(includeAvatar))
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

export type AssignableUser = {
  id: number;
  name: string;
  email: string;
  title: string | null;
  role: Role;
  departmentId: number | null;
  departmentName: string | null;
  avatarUrl: string | null;
};

function assignableColumns(includeAvatar: boolean) {
  return {
    id: users.id,
    name: users.name,
    email: users.email,
    title: users.title,
    role: users.role,
    departmentId: users.departmentId,
    departmentName: departments.name,
    avatarUrl: includeAvatar ? users.avatarUrl : sql<string | null>`null`,
  };
}

/**
 * Melengkapi nama departemen untuk user ber-role SPV yang tidak memiliki
 * department_id, memakai pemetaan spv_departments.
 */
async function fillSpvDepartmentLabels(
  rows: AssignableUser[],
): Promise<AssignableUser[]> {
  const spvIds = rows
    .filter((row) => row.role === "SPV")
    .map((row) => row.id);
  if (spvIds.length === 0) return rows;

  const mappings = await db
    .select({
      spvId: spvDepartments.spvId,
      departmentName: departments.name,
    })
    .from(spvDepartments)
    .innerJoin(departments, eq(spvDepartments.departmentId, departments.id))
    .where(inArray(spvDepartments.spvId, spvIds));

  const namesBySpv = new Map<number, string[]>();
  for (const mapping of mappings) {
    const list = namesBySpv.get(mapping.spvId) ?? [];
    list.push(mapping.departmentName);
    namesBySpv.set(mapping.spvId, list);
  }

  return rows.map((row) => ({
    ...row,
    departmentName:
      row.departmentName ??
      (row.role === "SPV"
        ? (namesBySpv.get(row.id)?.join(", ") ?? null)
        : null),
  }));
}

/**
 * User yang dapat dipilih sebagai PIC tugas.
 * - HOD: seluruh SPV dan STAFF aktif (untuk pembuatan tugas).
 * - SPV: STAFF aktif dalam departemen yang dikelola (+ dirinya sendiri bila
 *   includeSelf, untuk konteks melihat/mengerjakan tugas miliknya).
 * - STAFF: dirinya sendiri.
 */
export async function getAssignableUsers(
  user: SessionUser,
  options: { includeSelf?: boolean; includeAvatar?: boolean } = {},
): Promise<AssignableUser[]> {
  const includeAvatar = options.includeAvatar !== false;
  const columns = assignableColumns(includeAvatar);

  if (user.role === "STAFF") {
    const [row] = await db
      .select(columns)
      .from(users)
      .leftJoin(departments, eq(users.departmentId, departments.id))
      .where(eq(users.id, user.id))
      .limit(1);
    return row ? [row] : [];
  }

  if (user.role === "SPV") {
    const departmentIds = await getScopedDepartmentIds(user);
    const staffRows =
      departmentIds.length === 0
        ? []
        : await db
            .select(columns)
            .from(users)
            .leftJoin(departments, eq(users.departmentId, departments.id))
            .where(
              and(
                eq(users.role, "STAFF"),
                eq(users.isActive, true),
                inArray(users.departmentId, departmentIds),
              ),
            )
            .orderBy(asc(departments.name), asc(users.name));

    if (!options.includeSelf) return staffRows;

    const [selfRow] = await db
      .select(columns)
      .from(users)
      .leftJoin(departments, eq(users.departmentId, departments.id))
      .where(eq(users.id, user.id))
      .limit(1);

    if (!selfRow) return staffRows;

    const [labelledSelf] = await fillSpvDepartmentLabels([selfRow]);
    return [labelledSelf, ...staffRows];
  }

  const rows = await db
    .select(columns)
    .from(users)
    .leftJoin(departments, eq(users.departmentId, departments.id))
    .where(
      and(inArray(users.role, ["SPV", "STAFF"]), eq(users.isActive, true)),
    )
    .orderBy(asc(users.role), asc(users.name));

  return fillSpvDepartmentLabels(rows);
}
