import { NextResponse } from "next/server";

import { SeedConflictError, seedDatabase } from "@/db/seed";
import { getCurrentUser } from "@/lib/auth";

export async function POST(request: Request) {
  let requestedForce = false;
  let resetConfirmation = "";

  try {
    const body = (await request.json()) as {
      force?: unknown;
      resetConfirmation?: unknown;
    };
    requestedForce = body.force === true;
    resetConfirmation =
      typeof body.resetConfirmation === "string"
        ? body.resetConfirmation
        : "";
  } catch {
    requestedForce = false;
  }

  let force = false;
  if (requestedForce) {
    try {
      const user = await getCurrentUser();
      force = user?.role === "HOD";
    } catch {
      force = false;
    }

    // Reset dari halaman login (tanpa sesi) memerlukan konfirmasi eksplisit.
    // Ini hanya untuk aplikasi demo; lindungi endpoint ini di production.
    if (!force && resetConfirmation === "RESET_BUSOPS_DEMO") {
      force = true;
    }
  }

  try {
    const result = await seedDatabase(force);
    return NextResponse.json({
      ok: true,
      message: "Data awal BusOps Monitor berhasil dibuat.",
      ...result,
    });
  } catch (error) {
    if (error instanceof SeedConflictError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }

    console.error("Seed error:", error);
    return NextResponse.json(
      {
        error:
          "Seed gagal. Pastikan DATABASE_URL valid dan database Neon dapat diakses.",
      },
      { status: 500 },
    );
  }
}
