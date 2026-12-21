import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { spvDepartments, users } from "@/db/schema";
import { getScopedDepartmentIds } from "@/lib/access";
import { getCurrentUser } from "@/lib/auth";
import { hashPassword } from "@/lib/password";
import {
  getManagedUsers,
  TEMPORARY_PASSWORD,
} from "@/lib/user-management";
import { BUSINESS_ENTITIES, type BusinessEntity } from "@/lib/constants";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function parseEntity(value: unknown): BusinessEntity | null | "INVALID" {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string") return "INVALID";
  const normalized = value.trim().toUpperCase();
  if (!normalized) return null;
  return (BUSINESS_ENTITIES as readonly string[]).includes(normalized)
    ? (normalized as BusinessEntity)
    : "INVALID";
}

function parseDepartmentIds(body: Record<string, unknown>): number[] {
  if (Array.isArray(body.departmentIds)) {
    return Array.from(
      new Set(
        body.departmentIds
          .map((value) => Number(value))
          .filter((value) => Number.isInteger(value) && value > 0),
      ),
    );
  }

  const departmentId = Number(body.departmentId);
  return Number.isInteger(departmentId) && departmentId > 0
    ? [departmentId]
    : [];
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
  }
  if (user.role !== "HOD" && user.role !== "SPV") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const managedUsers = await getManagedUsers(user);
  return NextResponse.json({ users: managedUsers });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
  }
  if (user.role !== "HOD" && user.role !== "SPV") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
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

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const requestedRole = typeof body.role === "string" ? body.role : "STAFF";
  const entity = parseEntity(body.entity);
  if (entity === "INVALID") {
    return NextResponse.json(
      { error: "Entitas tidak valid. Pilih AEI atau EPIC." },
      { status: 400 },
    );
  }

  if (name.length < 2 || name.length > 100) {
    return NextResponse.json(
      { error: "Nama wajib diisi (2–100 karakter)." },
      { status: 400 },
    );
  }
  if (!EMAIL_PATTERN.test(email)) {
    return NextResponse.json(
      { error: "Format email tidak valid." },
      { status: 400 },
    );
  }

  if (requestedRole !== "SPV" && requestedRole !== "STAFF") {
    return NextResponse.json(
      { error: "Role baru harus SPV atau STAFF." },
      { status: 400 },
    );
  }
  const role = requestedRole as "SPV" | "STAFF";

  if (user.role === "SPV" && role !== "STAFF") {
    return NextResponse.json(
      { error: "SPV hanya dapat menambahkan user ber-role STAFF." },
      { status: 403 },
    );
  }

  const departmentIds = parseDepartmentIds(body);
  if (departmentIds.length === 0) {
    return NextResponse.json(
      { error: "Departemen wajib dipilih." },
      { status: 400 },
    );
  }
  if (role === "STAFF" && departmentIds.length !== 1) {
    return NextResponse.json(
      { error: "Staff harus memiliki tepat satu departemen." },
      { status: 400 },
    );
  }

  const scopedDepartmentIds = await getScopedDepartmentIds(user);
  if (
    departmentIds.some(
      (departmentId) => !scopedDepartmentIds.includes(departmentId),
    )
  ) {
    return NextResponse.json(
      { error: "Anda tidak memiliki akses ke departemen tersebut." },
      { status: 403 },
    );
  }

  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (existing) {
    return NextResponse.json(
      { error: "Email sudah digunakan oleh user lain." },
      { status: 409 },
    );
  }

  try {
    const passwordHash = await hashPassword(TEMPORARY_PASSWORD);
    const [created] = await db
      .insert(users)
      .values({
        name,
        email,
        passwordHash,
        role,
        title: title || null,
        entity,
        departmentId: departmentIds[0],
        mustChangePassword: true,
        isActive: true,
      })
      .returning({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        title: users.title,
        entity: users.entity,
        departmentId: users.departmentId,
        mustChangePassword: users.mustChangePassword,
        isActive: users.isActive,
      });

    if (role === "SPV") {
      await db.insert(spvDepartments).values(
        departmentIds.map((departmentId) => ({
          spvId: created.id,
          departmentId,
        })),
      );
    }

    return NextResponse.json(
      { ok: true, user: created, temporaryPassword: TEMPORARY_PASSWORD },
      { status: 201 },
    );
  } catch (error) {
    console.error("Create user error:", error);
    return NextResponse.json(
      { error: "Gagal membuat user baru." },
      { status: 500 },
    );
  }
}
