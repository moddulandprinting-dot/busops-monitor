import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { tasks, users } from "@/db/schema";
import { canManageDepartment } from "@/lib/access";
import { getCurrentUser } from "@/lib/auth";
import { TASK_PRIORITIES, type TaskPriority } from "@/lib/constants";
import { getDueDate } from "@/lib/utils";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
  }

  if (user.role !== "HOD" && user.role !== "SPV") {
    return NextResponse.json(
      { error: "Hanya SPV atau HOD yang dapat menambah tugas." },
      { status: 403 },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: "Format request tidak valid." },
      { status: 400 },
    );
  }

  const assigneeId = Number(body.assigneeId);
  const week = Number(body.week);
  const dayOfWeek = Number(body.dayOfWeek);
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const description =
    typeof body.description === "string" ? body.description.trim() : "";
  const priorityValue =
    typeof body.priority === "string" ? body.priority : "medium";

  if (
    !Number.isInteger(assigneeId) ||
    !Number.isInteger(week) ||
    !Number.isInteger(dayOfWeek) ||
    week < 1 ||
    week > 4 ||
    dayOfWeek < 1 ||
    dayOfWeek > 6
  ) {
    return NextResponse.json(
      { error: "Staff, minggu, atau hari tidak valid." },
      { status: 400 },
    );
  }

  if (!title || title.length > 160) {
    return NextResponse.json(
      { error: "Judul tugas wajib diisi (maksimal 160 karakter)." },
      { status: 400 },
    );
  }

  const priority = (
    TASK_PRIORITIES as readonly string[]
  ).includes(priorityValue)
    ? (priorityValue as TaskPriority)
    : "medium";

  const [assignee] = await db
    .select({
      id: users.id,
      departmentId: users.departmentId,
    })
    .from(users)
    .where(and(eq(users.id, assigneeId), eq(users.role, "STAFF")))
    .limit(1);

  if (!assignee) {
    return NextResponse.json(
      { error: "Staff tidak ditemukan." },
      { status: 404 },
    );
  }

  if (
    !assignee.departmentId ||
    !(await canManageDepartment(user, assignee.departmentId))
  ) {
    return NextResponse.json(
      { error: "Anda tidak memiliki akses ke departemen staff tersebut." },
      { status: 403 },
    );
  }

  try {
    const [created] = await db
      .insert(tasks)
      .values({
        title,
        description: description || null,
        priority,
        departmentId: assignee.departmentId,
        assigneeId: assignee.id,
        creatorId: user.id,
        week,
        dayOfWeek,
        dueDate: getDueDate(week, dayOfWeek),
        status: "todo",
      })
      .returning();

    return NextResponse.json({ ok: true, task: created }, { status: 201 });
  } catch (error) {
    console.error("Create task error:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan tugas ke database." },
      { status: 500 },
    );
  }
}
