import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";

import { db } from "@/db";
import { departments, users } from "@/db/schema";
import type { Role } from "@/lib/constants";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/session";

export type SessionUser = {
  id: number;
  name: string;
  email: string;
  role: Role;
  title: string | null;
  departmentId: number | null;
  departmentName: string | null;
  mustChangePassword: boolean;
  isActive: boolean;
  avatarUrl: string | null;
};

export async function getCurrentUser(): Promise<SessionUser | null> {
  const token = cookies().get(SESSION_COOKIE)?.value;
  const userId = verifySessionToken(token);
  if (!userId) return null;

  const [row] = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      title: users.title,
      departmentId: users.departmentId,
      departmentName: departments.name,
      mustChangePassword: users.mustChangePassword,
      isActive: users.isActive,
      avatarUrl: users.avatarUrl,
    })
    .from(users)
    .leftJoin(departments, eq(users.departmentId, departments.id))
    .where(eq(users.id, userId))
    .limit(1);

  if (!row || !row.isActive) return null;
  return row;
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export function isManager(user: Pick<SessionUser, "role">): boolean {
  return user.role === "HOD" || user.role === "SPV";
}
