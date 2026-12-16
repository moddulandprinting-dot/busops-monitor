import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { hashPassword, verifyPassword } from "@/lib/password";

export async function POST(request: Request) {
  const sessionUser = await getCurrentUser();
  if (!sessionUser) {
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

  const newPassword =
    typeof body.newPassword === "string" ? body.newPassword : "";
  const confirmPassword =
    typeof body.confirmPassword === "string" ? body.confirmPassword : "";
  const currentPassword =
    typeof body.currentPassword === "string" ? body.currentPassword : "";

  if (newPassword.length < 6) {
    return NextResponse.json(
      { error: "Password baru minimal 6 karakter." },
      { status: 400 },
    );
  }
  if (newPassword.length > 128) {
    return NextResponse.json(
      { error: "Password baru maksimal 128 karakter." },
      { status: 400 },
    );
  }
  if (newPassword !== confirmPassword) {
    return NextResponse.json(
      { error: "Konfirmasi password tidak sama." },
      { status: 400 },
    );
  }

  const [dbUser] = await db
    .select()
    .from(users)
    .where(eq(users.id, sessionUser.id))
    .limit(1);

  if (!dbUser || !dbUser.isActive) {
    return NextResponse.json(
      { error: "Akun tidak ditemukan atau sudah dinonaktifkan." },
      { status: 403 },
    );
  }

  if (!dbUser.mustChangePassword) {
    if (!currentPassword) {
      return NextResponse.json(
        { error: "Password saat ini wajib diisi." },
        { status: 400 },
      );
    }
    if (!(await verifyPassword(currentPassword, dbUser.passwordHash))) {
      return NextResponse.json(
        { error: "Password saat ini salah." },
        { status: 401 },
      );
    }
  }

  const passwordHash = await hashPassword(newPassword);
  await db
    .update(users)
    .set({ passwordHash, mustChangePassword: false })
    .where(eq(users.id, dbUser.id));

  return NextResponse.json({ ok: true, redirectTo: "/dashboard" });
}
