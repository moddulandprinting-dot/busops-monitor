import { and, eq, isNull } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { kpiEntries } from "@/db/schema";
import { getScopedDepartmentIds } from "@/lib/access";
import { getCurrentUser } from "@/lib/auth";
import {
  canInputIndividualKpi,
  getKpiDefinitionById,
  getKpiUserById,
  isValidPeriodMonth,
} from "@/lib/kpi-data";
import { evaluateKpiEntry } from "@/lib/kpi-v2";

export const dynamic = "force-dynamic";

function isValidHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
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

  const definitionId = Number(body.kpiDefinitionId);
  if (!Number.isInteger(definitionId) || definitionId <= 0) {
    return NextResponse.json(
      { error: "Definisi KPI tidak valid." },
      { status: 400 },
    );
  }

  const periodMonth =
    typeof body.periodMonth === "string" ? body.periodMonth.trim() : "";
  if (!isValidPeriodMonth(periodMonth)) {
    return NextResponse.json(
      { error: "Format periode harus YYYY-MM (contoh 2027-01)." },
      { status: 400 },
    );
  }

  const definition = await getKpiDefinitionById(definitionId);
  if (!definition) {
    return NextResponse.json(
      { error: "Definisi KPI tidak ditemukan." },
      { status: 404 },
    );
  }

  let entryUserId: number | null = null;

  if (definition.scope === "DEPARTMENT") {
    if (currentUser.role !== "HOD") {
      return NextResponse.json(
        { error: "Hanya HOD yang dapat menginput realisasi KPI Department." },
        { status: 403 },
      );
    }
  } else {
    const requestedUserId = Number(body.userId);
    if (!Number.isInteger(requestedUserId) || requestedUserId <= 0) {
      return NextResponse.json(
        { error: "User pemilik KPI Individual tidak valid." },
        { status: 400 },
      );
    }

    const targetUser = await getKpiUserById(requestedUserId);
    if (!targetUser) {
      return NextResponse.json(
        { error: "User pemilik KPI tidak ditemukan." },
        { status: 404 },
      );
    }

    if (!targetUser.roleGroup || targetUser.roleGroup !== definition.roleGroup) {
      return NextResponse.json(
        { error: "Definisi KPI tidak sesuai dengan grup posisi user." },
        { status: 400 },
      );
    }

    if (currentUser.role === "STAFF") {
      return NextResponse.json(
        { error: "Staff hanya dapat melihat KPI miliknya sendiri." },
        { status: 403 },
      );
    }

    const managedDepartmentIds =
      currentUser.role === "SPV"
        ? await getScopedDepartmentIds(currentUser)
        : [];

    if (
      !canInputIndividualKpi(
        currentUser,
        targetUser,
        managedDepartmentIds,
      )
    ) {
      if (currentUser.role === "SPV" && targetUser.id === currentUser.id) {
        return NextResponse.json(
          { error: "SPV tidak dapat menginput realisasi KPI miliknya sendiri." },
          { status: 403 },
        );
      }
      return NextResponse.json(
        {
          error:
            currentUser.role === "HOD"
              ? "HOD hanya dapat menginput realisasi KPI SPV."
              : "SPV hanya dapat menginput realisasi KPI Staff di departemen yang dikelola.",
        },
        { status: 403 },
      );
    }

    entryUserId = targetUser.id;
  }

  const rawStatus = typeof body.status === "string" ? body.status : "";
  const evidenceNote =
    typeof body.evidenceNote === "string"
      ? body.evidenceNote.trim().slice(0, 2000)
      : "";
  const evidenceUrl =
    typeof body.evidenceUrl === "string"
      ? body.evidenceUrl.trim().slice(0, 2000)
      : "";

  if (evidenceUrl && !isValidHttpUrl(evidenceUrl)) {
    return NextResponse.json(
      { error: "Link bukti harus berupa URL http/https yang valid." },
      { status: 400 },
    );
  }

  let actualValue: number | null = null;
  let naReason: string | null = null;
  let computedStatus: "ON_TARGET" | "OFF_TARGET" | "EMPTY" | "NA" = "EMPTY";
  let computedScore: number | null = null;

  if (rawStatus === "NA") {
    const reason =
      typeof body.naReason === "string"
        ? body.naReason.trim().slice(0, 1000)
        : "";
    if (!reason) {
      return NextResponse.json(
        { error: "Alasan N/A wajib diisi agar KPI dikecualikan dari pembagi bobot." },
        { status: 400 },
      );
    }
    naReason = reason;
    computedStatus = "NA";
    computedScore = null;
  } else {
    const rawActual = body.actualValue;
    const isBlank =
      rawActual === null ||
      rawActual === undefined ||
      (typeof rawActual === "string" && rawActual.trim() === "");

    if (!isBlank) {
      const parsedActual = Number(rawActual);
      if (
        !Number.isFinite(parsedActual) ||
        parsedActual < 0 ||
        parsedActual > 1_000_000_000_000
      ) {
        return NextResponse.json(
          { error: "Nilai realisasi harus berupa angka non-negatif yang valid." },
          { status: 400 },
        );
      }
      actualValue = parsedActual;

      const evaluated = evaluateKpiEntry({
        scoringType: definition.scoringType,
        targetValue: Number(definition.targetValue),
        actualValue: parsedActual,
      });
      computedStatus = evaluated.status as "ON_TARGET" | "OFF_TARGET" | "EMPTY";
      computedScore = evaluated.score;
    }
  }

  const values = {
    actualValue: actualValue === null ? null : String(actualValue),
    score: computedScore === null ? null : String(computedScore),
    status: computedStatus,
    naReason,
    evidenceNote: evidenceNote || null,
    evidenceUrl: evidenceUrl || null,
    inputById: currentUser.id,
    updatedAt: new Date(),
  };

  try {
    const identityCondition =
      entryUserId === null
        ? isNull(kpiEntries.userId)
        : eq(kpiEntries.userId, entryUserId);

    const [existing] = await db
      .select({ id: kpiEntries.id })
      .from(kpiEntries)
      .where(
        and(
          eq(kpiEntries.kpiDefinitionId, definition.id),
          eq(kpiEntries.periodMonth, periodMonth),
          identityCondition,
        ),
      )
      .limit(1);

    let saved;
    if (existing) {
      const [updated] = await db
        .update(kpiEntries)
        .set(values)
        .where(eq(kpiEntries.id, existing.id))
        .returning();
      saved = updated;
    } else {
      const [created] = await db
        .insert(kpiEntries)
        .values({
          kpiDefinitionId: definition.id,
          periodMonth,
          userId: entryUserId,
          ...values,
        })
        .returning();
      saved = created;
    }

    return NextResponse.json({
      ok: true,
      entry: saved,
      score: computedScore,
      status: computedStatus,
      message: "Realisasi KPI berhasil disimpan.",
    });
  } catch (error) {
    console.error("Save KPI entry error:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan realisasi KPI ke database." },
      { status: 500 },
    );
  }
}
