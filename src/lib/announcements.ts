import { desc, eq, inArray, isNull, or } from "drizzle-orm";

import { db } from "@/db";
import { departmentAnnouncements, departments, users } from "@/db/schema";
import { getScopedDepartmentIds } from "@/lib/access";
import type { SessionUser } from "@/lib/auth";

export type AnnouncementWithMeta = {
  id: number;
  title: string;
  content: string;
  departmentId: number | null;
  departmentName: string | null;
  authorId: number;
  authorName: string;
  createdAt: Date;
};

/**
 * Pengumuman/masukan informasi yang terlihat oleh user:
 * - HOD: seluruh departemen.
 * - SPV/STAFF: departemen dalam scope + pengumuman global (department_id null).
 */
export async function getScopedAnnouncements(
  user: SessionUser,
  limit = 50,
): Promise<AnnouncementWithMeta[]> {
  const departmentIds = await getScopedDepartmentIds(user);
  const scope =
    departmentIds.length > 0
      ? or(
          isNull(departmentAnnouncements.departmentId),
          inArray(departmentAnnouncements.departmentId, departmentIds),
        )
      : isNull(departmentAnnouncements.departmentId);

  return db
    .select({
      id: departmentAnnouncements.id,
      title: departmentAnnouncements.title,
      content: departmentAnnouncements.content,
      departmentId: departmentAnnouncements.departmentId,
      departmentName: departments.name,
      authorId: departmentAnnouncements.authorId,
      authorName: users.name,
      createdAt: departmentAnnouncements.createdAt,
    })
    .from(departmentAnnouncements)
    .leftJoin(
      departments,
      eq(departments.id, departmentAnnouncements.departmentId),
    )
    .innerJoin(users, eq(users.id, departmentAnnouncements.authorId))
    .where(scope)
    .orderBy(desc(departmentAnnouncements.createdAt))
    .limit(limit);
}
