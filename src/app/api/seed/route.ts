import { NextResponse } from "next/server";

import { seedDatabase } from "@/db/seed";
import { authorizeSeedRequest } from "@/lib/seed-access";

export const dynamic = "force-dynamic";

async function runSeed(reset: boolean) {
  try {
    const result = await seedDatabase(reset);
    const message = reset
      ? "Database berhasil di-reset: 4 departemen dan akun admin@anemone.id telah dibuat/diperbarui."
      : result.adminUpdated
        ? "Struktur awal sudah tersedia. Password akun admin@anemone.id telah diselaraskan."
        : "Struktur awal Business Operations Workspace berhasil dibuat.";

    return NextResponse.json({
      ok: true,
      message,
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
  const denied = await authorizeSeedRequest();
  if (denied) return denied;

  const url = new URL(request.url);
  const reset =
    url.searchParams.get("reset") === "true" ||
    url.searchParams.get("force") === "true";

  return runSeed(reset);
}

export async function POST(request: Request) {
  const denied = await authorizeSeedRequest();
  if (denied) return denied;

  const url = new URL(request.url);
  let reset =
    url.searchParams.get("reset") === "true" ||
    url.searchParams.get("force") === "true";

  try {
    const body = (await request.json()) as {
      reset?: unknown;
      force?: unknown;
    };
    if (body.reset === true || body.force === true) {
      reset = true;
    }
  } catch {
    // Body opsional: reset dapat dikirim lewat query string.
  }

  return runSeed(reset);
}
