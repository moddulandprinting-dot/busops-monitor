import { NextResponse } from "next/server";

import { seedDatabase } from "@/db/seed";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const RESET_CONFIRMATION = "RESET_BUSOPS_DEMO";

async function runSeed(forceRequested: boolean, resetConfirmation: string) {
  let force = false;

  if (forceRequested) {
    try {
      const user = await getCurrentUser();
      force = user?.role === "HOD";
    } catch {
      force = false;
    }

    // Reset dari halaman login (tanpa sesi) memerlukan konfirmasi eksplisit.
    // Ini hanya untuk aplikasi demo; lindungi endpoint ini di production.
    if (!force && resetConfirmation === RESET_CONFIRMATION) {
      force = true;
    }
  }

  try {
    const result = await seedDatabase(force);
    return NextResponse.json({
      ok: true,
      message: force
        ? "Data demo berhasil di-reset dan di-seed ulang."
        : result.skippedTasks
          ? "Data awal sudah tersedia. Seed bersifat idempotent, tidak ada duplikasi."
          : "Data awal AEI Business Operation berhasil dibuat.",
      ...result,
    });
  } catch (error) {
    console.error("Seed error:", error);
    return NextResponse.json(
      {
        error:
          "Seed gagal. Periksa /api/health lalu pastikan DATABASE_URL valid dan database Neon dapat diakses.",
      },
      { status: 500 },
    );
  }
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  return runSeed(
    url.searchParams.get("force") === "true",
    url.searchParams.get("confirm") ?? "",
  );
}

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

  return runSeed(requestedForce, resetConfirmation);
}
