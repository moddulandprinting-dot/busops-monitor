import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { spvDepartments, users } from "@/db/schema";
import { getScopedDepartmentIds } from "@/lib/access";
import { getCurrentUser } from "@/lib/auth";
import { hashPassword } from "@/lib/password";
import { TEMPORARY_PASSWORD } from "@/lib/user-management";
import { BUSINESS_ENTITIES, type BusinessEntity } from "@/lib/constants";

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

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
  }
  if (user.role !== "HOD") {
    return NextResponse.json(
      { error: "Hanya HOD yang dapat mengubah atau mereset user." },
      { status: 403 },
    );
  }

  const userId = Number(params.id);
  if (!Number.isInteger(userId)) {
    return NextResponse.json({ error: "ID user tidak valid." }, { status: 400 });
  }

  const [target] = await db
    .select()
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!target) {
    return NextResponse.json({ error: "User tidak ditemukan." }, { status: 404 });
  }
  if (target.role === "HOD") {
    return NextResponse.json(
      { error: "Akun HOD tidak dapat diubah dari halaman ini." },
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

  if (body.action === "reset-password") {
    const passwordHash = await hashPassword(TEMPORARY_PASSWORD);
    const [updated] = await db
      .update(users)
      .set({ passwordHash, mustChangePassword: true })
      .where(eq(users.id, target.id))
      .returning({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
      });

    return NextResponse.json({
      ok: true,
      user: updated,
      temporaryPassword: TEMPORARY_PASSWORD,
    });
  }

  const nextName =
    typeof body.name === "string" ? body.name.trim() : target.name;
  if (nextName.length < 2 || nextName.length > 100) {
    return NextResponse.json(
      { error: "Nama wajib diisi (2–100 karakter)." },
      { status: 400 },
    );
  }

  const nextTitle =
    body.title === undefined
      ? target.title
      : typeof body.title === "string" && body.title.trim()
        ? body.title.trim()
        : null;

  const roleValue = typeof body.role === "string" ? body.role : target.role;
  if (roleValue !== "SPV" && roleValue !== "STAFF") {
    return NextResponse.json(
      { error: "Role harus SPV atau STAFF." },
      { status: 400 },
    );
  }
  const nextRole = roleValue;

  const nextIsActive =
    typeof body.isActive === "boolean" ? body.isActive : target.isActive;

  const parsedEntity = parseEntity(body.entity);
  if (parsedEntity === "INVALID") {
    return NextResponse.json(
      { error: "Entitas tidak valid. Pilih AEI atau EPIC." },
      { status: 400 },
    );
  }
  const nextEntity = body.entity === undefined ? target.entity : parsedEntity;

  const hasDepartmentInput =
    Array.isArray(body.departmentIds) || body.departmentId !== undefined;
  const requestedDepartmentIds = parseDepartmentIds(body);
  const existingMappings = await db
    .select({ departmentId: spvDepartments.departmentId })
    .from(spvDepartments)
    .where(eq(spvDepartments.spvId, target.id));

  const nextDepartmentIds =
    nextRole === "SPV"
      ? hasDepartmentInput
        ? requestedDepartmentIds
        : existingMappings.length > 0
          ? existingMappings.map((mapping) => mapping.departmentId)
          : target.departmentId
            ? [target.departmentId]
            : []
      : hasDepartmentInput
        ? requestedDepartmentIds
        : target.departmentId
          ? [target.departmentId]
          : [];

  if (nextRole === "STAFF" && nextDepartmentIds.length !== 1) {
    return NextResponse.json(
      { error: "Staff harus memiliki tepat satu departemen." },
      { status: 400 },
    );
  }
  if (nextRole === "SPV" && nextDepartmentIds.length === 0) {
    return NextResponse.json(
      { error: "SPV harus memiliki minimal satu departemen." },
      { status: 400 },
    );
  }

  const scopedDepartmentIds = await getScopedDepartmentIds(user);
  if (
    nextDepartmentIds.some(
      (departmentId) => !scopedDepartmentIds.includes(departmentId),
    )
  ) {
    return NextResponse.json(
      { error: "Departemen tidak valid." },
      { status: 400 },
    );
  }

  const [updated] = await db
    .update(users)
    .set({
      name: nextName,
      title: nextTitle,
      role: nextRole,
      entity: nextEntity as BusinessEntity | null,
      departmentId: nextDepartmentIds[0],
      isActive: nextIsActive,
    })
    .where(eq(users.id, target.id))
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

  await db
    .delete(spvDepartments)
    .where(eq(spvDepartments.spvId, target.id));

  if (nextRole === "SPV") {
    await db.insert(spvDepartments).values(
      nextDepartmentIds.map((departmentId) => ({
        spvId: target.id,
        departmentId,
      })),
    );
  }

  return NextResponse.json({ ok: true, user: updated });
}
