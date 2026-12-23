import { NextResponse } from "next/server";

import { db } from "@/db";
import { users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

/**
 * Seed mengubah data global (bahkan menghapus seluruh data dengan reset),
 * jadi hanya boleh dijalankan oleh HOD yang sedang login.
 *
 * Pengecualian: database masih kosong / tabel belum dibuat (bootstrap
 * pertama setelah deploy) agar setup awal tetap bisa dilakukan.
 */
export async function authorizeSeedRequest(): Promise<NextResponse | null> {
  const user = await getCurrentUser();
  if (user?.role === "HOD") return null;

  try {
    const [existingUser] = await db
      .select({ id: users.id })
      .from(users)
      .limit(1);
    if (!existingUser) return null;
  } catch {
    // Tabel belum ada pada database baru -> izinkan bootstrap seed.
    return null;
  }

  return NextResponse.json(
    {
      error:
        "Seed hanya dapat dijalankan oleh HOD yang login. Login sebagai admin lalu coba lagi.",
    },
    { status: 403 },
  );
}
