import { getCurrentUser } from "@/lib/auth";
import { KPI_ROLE_GROUP_LABELS } from "@/lib/constants";
import { buildCsv } from "@/lib/csv";
import {
  getScopedIndividualScorecards,
  normalizePeriodMonth,
  type IndividualRoleFilter,
} from "@/lib/kpi-data";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return new Response("Unauthorized", { status: 401 });
  }

  const url = new URL(request.url);
  const month = normalizePeriodMonth(url.searchParams.get("month"));
  const roleParam = url.searchParams.get("role");
  const roleFilter: IndividualRoleFilter =
    roleParam === "SPV" || roleParam === "STAFF" ? roleParam : "all";

  const { scorecards } = await getScopedIndividualScorecards(
    user,
    month,
    roleFilter,
  );

  const header = [
    "Bulan",
    "Nama",
    "Email",
    "Role",
    "Departemen",
    "Role Group",
    "KPI",
    "Pilar",
    "Target",
    "Nilai Target",
    "Bobot (%)",
    "Realisasi",
    "Skor",
    "Status",
    "Alasan N/A",
    "Catatan Bukti",
    "URL Bukti",
    "Weighted Score",
    "Coverage (%)",
  ];

  const rows = scorecards.flatMap((scorecard) =>
    scorecard.summary.items.length > 0
      ? scorecard.summary.items.map((item) => [
          month,
          scorecard.user.name,
          scorecard.user.email,
          scorecard.user.role,
          scorecard.user.scopeLabel,
          KPI_ROLE_GROUP_LABELS[scorecard.user.roleGroup ?? ""] ??
            scorecard.user.roleGroup ??
            "",
          item.definition.name,
          item.definition.pilar ?? "",
          item.definition.targetText,
          item.targetValue,
          item.weight,
          item.actualValue ?? "",
          item.score ?? "",
          item.status,
          item.naReason ?? "",
          item.evidenceNote ?? "",
          item.evidenceUrl ?? "",
          scorecard.summary.weightedScore,
          scorecard.summary.coverage,
        ])
      : [
          [
            month,
            scorecard.user.name,
            scorecard.user.email,
            scorecard.user.role,
            scorecard.user.scopeLabel,
            KPI_ROLE_GROUP_LABELS[scorecard.user.roleGroup ?? ""] ??
              scorecard.user.roleGroup ??
              "",
            "Belum ada definisi KPI",
            "",
            "",
            "",
            "",
            "",
            "",
            "EMPTY",
            "",
            "",
            "",
            scorecard.summary.weightedScore,
            scorecard.summary.coverage,
          ],
        ],
  );

  return new Response(buildCsv([header, ...rows]), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="busops-kpi-individual-${month}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
