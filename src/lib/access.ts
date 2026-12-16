import { eq } from "drizzle-orm";

import { db } from "@/db";
import { departments, spvDepartments } from "@/db/schema";
import type { SessionUser } from "@/lib/auth";

/**
 * Mengembalikan seluruh department yang berada dalam scope user.
 * HOD: semua department, SPV: department yang dibawahi, Staff: department sendiri.
 */
export async function getScopedDepartmentIds(
  user: SessionUser,
): Promise<number[]> {
  if (user.role === "HOD") {
    const rows = await db.select({ id: departments.id }).from(departments);
    return rows.map((row) => row.id);
  }

  if (user.role === "SPV") {
    const rows = await db
      .select({ id: spvDepartments.departmentId })
      .from(spvDepartments)
      .where(eq(spvDepartments.spvId, user.id));
    return rows.map((row) => row.id);
  }

  return user.departmentId ? [user.departmentId] : [];
}

export async function canManageDepartment(
  user: SessionUser,
  departmentId: number,
): Promise<boolean> {
  if (user.role === "HOD") return true;
  if (user.role !== "SPV") return false;
  const scoped = await getScopedDepartmentIds(user);
  return scoped.includes(departmentId);
}

export async function canViewDepartment(
  user: SessionUser,
  departmentId: number,
): Promise<boolean> {
  const scoped = await getScopedDepartmentIds(user);
  return scoped.includes(departmentId);
}
