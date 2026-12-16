import { eq, sql } from "drizzle-orm";

import { db } from "@/db";
import { departments, tasks, users } from "@/db/schema";
import { hashPassword } from "@/lib/password";

import { ensureSchema } from "./ensure-schema";

type DepartmentSeed = { name: string; code: string };

const departmentSeeds: DepartmentSeed[] = [
  { name: "Finance", code: "FIN" },
  { name: "Accounting", code: "ACC" },
  { name: "Tax", code: "TAX" },
  { name: "Warehouse", code: "WH" },
];

const adminSeed = {
  name: "Administrator HOD",
  email: "admin@anemone.id",
  password: "AdminAnemone123!",
  role: "HOD" as const,
  title: "Head of Business Operation",
};

export async function seedDatabase(force = false) {
  await ensureSchema();

  if (force) {
    await db.execute(
      sql`TRUNCATE TABLE tasks, spv_departments, users, departments RESTART IDENTITY CASCADE`,
    );
  }

  const insertedDepartments = await db
    .insert(departments)
    .values(departmentSeeds)
    .onConflictDoNothing()
    .returning();

  const allDepartments = await db.select().from(departments);
  const departmentNames = new Set(
    allDepartments.map((department) => department.name),
  );
  const missingDepartments = departmentSeeds.filter(
    (department) => !departmentNames.has(department.name),
  );
  if (missingDepartments.length > 0) {
    throw new Error(
      `Seed gagal: departemen tidak tersedia (${missingDepartments
        .map((department) => department.name)
        .join(", ")}).`,
    );
  }

  const [existingAdmin] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, adminSeed.email))
    .limit(1);

  // Selalu upsert akun admin. Dengan begitu, jika akun sudah ada tetapi
  // hash password-nya berasal dari seed lama / metode lain, password akan
  // diselaraskan kembali dengan helper hashPassword() yang sama seperti login.
  const passwordHash = await hashPassword(adminSeed.password);
  const [admin] = await db
    .insert(users)
    .values({
      name: adminSeed.name,
      email: adminSeed.email,
      passwordHash,
      role: adminSeed.role,
      title: adminSeed.title,
      departmentId: null,
      mustChangePassword: false,
      isActive: true,
    })
    .onConflictDoUpdate({
      target: users.email,
      set: {
        name: adminSeed.name,
        passwordHash,
        role: adminSeed.role,
        title: adminSeed.title,
        departmentId: null,
        mustChangePassword: false,
        isActive: true,
      },
    })
    .returning({ id: users.id });

  const allUsers = await db.select().from(users);
  const [taskCountRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(tasks);
  const taskCount = taskCountRow?.count ?? 0;

  return {
    departments: insertedDepartments.length,
    users: existingAdmin ? 0 : admin ? 1 : 0,
    adminUpdated: Boolean(existingAdmin),
    tasks: 0,
    skippedTasks: taskCount > 0,
    alreadySeeded:
      insertedDepartments.length === 0 && Boolean(existingAdmin),
    totals: {
      departments: allDepartments.length,
      users: allUsers.length,
      tasks: taskCount,
    },
  };
}
