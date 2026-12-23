import { NextResponse } from "next/server";

import { seedKpiMaster } from "@/db/kpi-seed";
import { authorizeSeedRequest } from "@/lib/seed-access";

export const dynamic = "force-dynamic";

export async function POST() {
  const denied = await authorizeSeedRequest();
  if (denied) return denied;

  try {
    const result = await seedKpiMaster();
    return NextResponse.json({
      ok: true,
      message:
        result.inserted > 0
          ? `Master KPI 2027 berhasil ditambahkan (${result.inserted} definisi baru).`
          : "Master KPI 2027 sudah lengkap. Tidak ada data yang diubah.",
      ...result,
    });
  } catch (error) {
    console.error("KPI master seed error:", error);
    return NextResponse.json(
      {
        error:
          "Seed master KPI gagal. Pastikan DATABASE_URL valid dan tabel KPI sudah tersinkron.",
      },
      { status: 500 },
    );
  }
}
