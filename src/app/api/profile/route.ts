import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { AVATAR_PRESET_KEYS } from "@/lib/avatar-presets";
import {
  isValidHttpUrl,
  validateAttachmentDataUrl,
} from "@/lib/uploads";

export async function PATCH(request: Request) {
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

  const updates: { name?: string; avatarUrl?: string | null } = {};

  if (body.name !== undefined) {
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (name.length < 2 || name.length > 100) {
      return NextResponse.json(
        { error: "Nama wajib diisi (2–100 karakter)." },
        { status: 400 },
      );
    }
    updates.name = name;
  }

  if (body.avatarUrl !== undefined) {
    const raw = body.avatarUrl;
    if (raw === null || raw === "") {
      updates.avatarUrl = null;
    } else if (typeof raw !== "string") {
      return NextResponse.json(
        { error: "Format avatar tidak valid." },
        { status: 400 },
      );
    } else {
      const value = raw.trim();
      if (value.startsWith("preset:")) {
        const key = value.slice("preset:".length);
        if (!AVATAR_PRESET_KEYS.includes(key)) {
          return NextResponse.json(
            { error: "Pilihan avatar bawaan tidak dikenal." },
            { status: 400 },
          );
        }
        updates.avatarUrl = value;
      } else if (value.startsWith("data:")) {
        const attachmentError = validateAttachmentDataUrl(value, {
          imagesOnly: true,
        });
        if (attachmentError) {
          return NextResponse.json(
            { error: `Foto profil: ${attachmentError}` },
            { status: 400 },
          );
        }
        updates.avatarUrl = value;
      } else if (isValidHttpUrl(value)) {
        updates.avatarUrl = value;
      } else {
        return NextResponse.json(
          { error: "Avatar harus berupa gambar terunggah, preset, atau URL." },
          { status: 400 },
        );
      }
    }
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json(
      { error: "Tidak ada perubahan yang dikirim." },
      { status: 400 },
    );
  }

  const [updated] = await db
    .update(users)
    .set(updates)
    .where(eq(users.id, sessionUser.id))
    .returning({
      id: users.id,
      name: users.name,
      email: users.email,
      avatarUrl: users.avatarUrl,
    });

  return NextResponse.json({ ok: true, user: updated });
}
