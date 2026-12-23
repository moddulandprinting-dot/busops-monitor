import { NextResponse } from "next/server";

import { db } from "@/db";
import { departmentAnnouncements } from "@/db/schema";
import { getScopedDepartmentIds } from "@/lib/access";
import { getScopedAnnouncements } from "@/lib/announcements";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
  }

  const announcements = await getScopedAnnouncements(user);
  return NextResponse.json({ announcements });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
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

  const title = typeof body.title === "string" ? body.title.trim() : "";
  const content = typeof body.content === "string" ? body.content.trim() : "";

  if (title.length < 3 || title.length > 160) {
    return NextResponse.json(
      { error: "Judul wajib diisi (3–160 karakter)." },
      { status: 400 },
    );
  }
  if (!content || content.length > 5000) {
    return NextResponse.json(
      { error: "Isi informasi wajib diisi (maksimal 5000 karakter)." },
      { status: 400 },
    );
  }

  let departmentId: number | null = null;
  const rawDepartment = body.departmentId;
  if (
    rawDepartment !== undefined &&
    rawDepartment !== null &&
    rawDepartment !== ""
  ) {
    const parsed = Number(rawDepartment);
    if (!Number.isInteger(parsed) || parsed <= 0) {
      return NextResponse.json(
        { error: "Departemen tidak valid." },
        { status: 400 },
      );
    }
    departmentId = parsed;
  }

  const scopedDepartmentIds = await getScopedDepartmentIds(user);
  if (
    departmentId !== null &&
    !scopedDepartmentIds.includes(departmentId)
  ) {
    return NextResponse.json(
      { error: "Anda tidak memiliki akses ke departemen tersebut." },
      { status: 403 },
    );
  }

  // Staff selalu menulis ke departemennya sendiri agar scope tetap jelas.
  if (departmentId === null && user.role === "STAFF") {
    if (!user.departmentId) {
      return NextResponse.json(
        { error: "Akun Anda belum terhubung ke departemen." },
        { status: 400 },
      );
    }
    departmentId = user.departmentId;
  }

  const [created] = await db
    .insert(departmentAnnouncements)
    .values({
      title,
      content,
      departmentId,
      authorId: user.id,
    })
    .returning();

  return NextResponse.json({ ok: true, announcement: created }, { status: 201 });
}
