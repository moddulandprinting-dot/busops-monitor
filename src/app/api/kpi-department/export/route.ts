import { getCurrentUser } from "@/lib/auth";
import { buildCsv } from "@/lib/csv";
import {
  getDepartmentScorecard,
  normalizePeriodMonth,
} from "@/lib/kpi-data";
import { KPI_ROLE_GROUP_LABELS } from "@/lib/constants";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return new Response("Unauthorized", { status: 401 });
  }

  const url = new URL(request.url);
  const month = normalizePeriodMonth(url.searchParams.get("month"));
  const { summary } = await getDepartmentScorecard(month);

  const header = [
    "Bulan",
    "KPI",
    "Pilar",
    "Departemen",
    "Role Group",
    "Target",
    "Nilai Target",
    "Bobot (%)",
    "Realisasi",
    "Skor",
    "Status",
    "Alasan N/A",
    "Catatan Bukti",
    "URL Bukti",
    "Diperbarui",
  ];

  const rows = summary.items.map((item) => [
    month,
    item.definition.name,
    item.definition.pilar ?? "",
    item.definition.department ?? "",
    KPI_ROLE_GROUP_LABELS[item.definition.roleGroup] ??
      item.definition.roleGroup,
    item.definition.targetText,
    item.targetValue,
    item.weight,
    item.actualValue ?? "",
    item.score ?? "",
    item.status,
    item.naReason ?? "",
    item.evidenceNote ?? "",
    item.evidenceUrl ?? "",
    item.updatedAt ? item.updatedAt.toISOString() : "",
  ]);

  return new Response(buildCsv([header, ...rows]), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="busops-kpi-department-${month}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
