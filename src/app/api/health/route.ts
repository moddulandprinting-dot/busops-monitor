import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const databaseUrl = process.env.DATABASE_URL?.trim();

  if (!databaseUrl) {
    return NextResponse.json(
      {
        status: "error",
        db: "disconnected",
        error:
          "DATABASE_URL belum diset. Tambahkan di .env.local (lokal) atau Environment Variables Vercel.",
      },
      { status: 503 },
    );
  }

  try {
    const sql = neon(databaseUrl);
    await sql`SELECT 1`;
    return NextResponse.json({ status: "ok", db: "connected" });
  } catch (error) {
    const code =
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      typeof error.code === "string"
        ? error.code
        : undefined;

    return NextResponse.json(
      {
        status: "error",
        db: "disconnected",
        error:
          error instanceof Error ? error.message : "Koneksi database gagal.",
        ...(code ? { code } : {}),
        hint:
          "Pastikan DATABASE_URL Neon valid, database aktif, dan IP/SSL tidak diblokir.",
      },
      { status: 503 },
    );
  }
}
