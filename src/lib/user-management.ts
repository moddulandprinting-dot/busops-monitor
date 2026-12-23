import { and, asc, eq, inArray } from "drizzle-orm";

import { db } from "@/db";
import { departments, spvDepartments, users } from "@/db/schema";
import { getScopedDepartmentIds } from "@/lib/access";
import type { SessionUser } from "@/lib/auth";
import type { BusinessEntity, Role } from "@/lib/constants";

export const TEMPORARY_PASSWORD = "Anemone123!";

export type ManagedUser = {
  id: number;
  name: string;
  email: string;
  role: Role;
  title: string | null;
  entity: BusinessEntity | null;
  departmentId: number | null;
  departmentName: string | null;
  mustChangePassword: boolean;
  isActive: boolean;
  avatarUrl: string | null;
  managedDepartmentIds: number[];
};

export async function getManagedUsers(
  user: SessionUser,
): Promise<ManagedUser[]> {
  if (user.role !== "HOD" && user.role !== "SPV") return [];

  let rows;

  if (user.role === "HOD") {
    rows = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        title: users.title,
        entity: users.entity,
        departmentId: users.departmentId,
        departmentName: departments.name,
        mustChangePassword: users.mustChangePassword,
        isActive: users.isActive,
        avatarUrl: users.avatarUrl,
      })
      .from(users)
      .leftJoin(departments, eq(users.departmentId, departments.id))
      .where(inArray(users.role, ["SPV", "STAFF"]))
      .orderBy(asc(users.role), asc(departments.name), asc(users.name));
  } else {
    const departmentIds = await getScopedDepartmentIds(user);
    if (departmentIds.length === 0) return [];

    rows = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        title: users.title,
        entity: users.entity,
        departmentId: users.departmentId,
        departmentName: departments.name,
        mustChangePassword: users.mustChangePassword,
        isActive: users.isActive,
        avatarUrl: users.avatarUrl,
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

  const spvIds = rows
    .filter((row) => row.role === "SPV")
    .map((row) => row.id);

  const mappings =
    spvIds.length > 0
      ? await db
          .select({
            spvId: spvDepartments.spvId,
            departmentId: spvDepartments.departmentId,
          })
          .from(spvDepartments)
          .where(inArray(spvDepartments.spvId, spvIds))
      : [];

  const mappingBySpv = new Map<number, number[]>();
  for (const mapping of mappings) {
    const list = mappingBySpv.get(mapping.spvId) ?? [];
    list.push(mapping.departmentId);
    mappingBySpv.set(mapping.spvId, list);
  }

  return rows.map((row) => ({
    ...row,
    entity: (row.entity as BusinessEntity | null) ?? null,
    managedDepartmentIds: mappingBySpv.get(row.id) ?? [],
  }));
}
