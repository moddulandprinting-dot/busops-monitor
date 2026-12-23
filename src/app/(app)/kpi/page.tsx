import {
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Download,
  Gauge,
  Info,
  Link2,
  ShieldCheck,
  Users,
} from "lucide-react";
import Link from "next/link";

import { KpiEntryButton } from "@/components/kpi-entry-button";
import { PageHeader } from "@/components/page-header";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty-state";
import { KpiStatusBadge } from "@/components/ui/kpi-status-badge";
import { Progress } from "@/components/ui/progress";
import { requireUser } from "@/lib/auth";
import {
  BUSINESS_ENTITIES,
  KPI_ROLE_GROUP_LABELS,
  ROLE_LABELS,
  getKpiRoleGroupLabel,
} from "@/lib/constants";
import {
  canInputIndividualKpi,
  formatPeriodLabel,
  getScopedIndividualScorecards,
  normalizePeriodMonth,
  type IndividualEntityFilter,
  type IndividualRoleFilter,
} from "@/lib/kpi-data";
import { cn, initials } from "@/lib/utils";

export const dynamic = "force-dynamic";

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

function formatNumber(value: number | null, digits = 2): string {
  if (value === null) return "—";
  if (Number.isInteger(value)) return String(value);
  return value.toLocaleString("id-ID", { maximumFractionDigits: digits });
}

function scoreTone(score: number) {
  if (score >= 80) return { text: "text-emerald-600", bar: "bg-emerald-500" };
  if (score >= 60) return { text: "text-amber-600", bar: "bg-amber-500" };
  return { text: "text-rose-600", bar: "bg-rose-500" };
}

export default async function KpiIndividualPage({
  searchParams,
}: {
  searchParams?: {
    month?: string | string[];
    role?: string | string[];
    entity?: string | string[];
  };
}) {
  const user = await requireUser();
  const month = normalizePeriodMonth(first(searchParams?.month));
  const roleParam = first(searchParams?.role);
  const roleFilter: IndividualRoleFilter =
    roleParam === "SPV" || roleParam === "STAFF" ? roleParam : "all";
  const entityParam = first(searchParams?.entity);
  const entityFilter: IndividualEntityFilter =
    entityParam === "AEI" || entityParam === "EPIC" ? entityParam : "all";

  const { scorecards, managedDepartmentIds } =
    await getScopedIndividualScorecards(user, month, roleFilter, entityFilter);

  const average = (values: number[]) =>
    values.length === 0
      ? 0
      : Math.round(
          (values.reduce((total, value) => total + value, 0) / values.length) *
            10,
        ) / 10;

  const scoredCards = scorecards.filter(
    (scorecard) => scorecard.definitions.length > 0,
  );
  const averageWeighted = average(
    scoredCards.map((scorecard) => scorecard.summary.weightedScore),
  );
  const averageCoverage = average(
    scoredCards
      .filter((scorecard) => scorecard.summary.applicableWeight > 0)
      .map((scorecard) => scorecard.summary.coverage),
  );
  const totalOnTarget = scorecards.reduce(
    (total, scorecard) => total + scorecard.summary.counts.onTarget,
    0,
  );
  const totalOffTarget = scorecards.reduce(
    (total, scorecard) => total + scorecard.summary.counts.offTarget,
    0,
  );
  const totalValidated = scorecards.reduce(
    (total, scorecard) => total + scorecard.summary.counts.validated,
    0,
  );

  const exportRole =
    user.role === "HOD" && roleFilter !== "all" ? `&role=${roleFilter}` : "";
  const exportEntity =
    user.role === "HOD" && entityFilter !== "all" ? `&entity=${entityFilter}` : "";
  const exportHref = `/api/kpi/individual/export?month=${month}${exportRole}${exportEntity}`;

  const buildHref = (role: IndividualRoleFilter, entity: IndividualEntityFilter) => {
    const params = new URLSearchParams({ month });
    if (role !== "all") params.set("role", role);
    if (entity !== "all") params.set("entity", entity);
    return `/kpi?${params.toString()}`;
  };

  return (
    <div>
      <PageHeader
        eyebrow="KPI Architecture v2.0 · Scorecard Individual 2027"
        title="KPI Individual"
        description="Scorecard KPI individual berbasis master definisi 2027 dan realisasi bulanan sesuai hierarki input Staff, SPV, dan HOD."
        action={
          <div className="flex flex-wrap items-center gap-2">
            {user.role === "HOD" ? (
              <>
                <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
                  {(
                    [
                      { value: "all", label: "Semua Role" },
                      { value: "SPV", label: "SPV" },
                      { value: "STAFF", label: "Staff" },
                    ] as const
                  ).map((option) => (
                    <Link
                      key={option.value}
                      href={buildHref(option.value, entityFilter)}
                      className={cn(
                        "rounded-lg px-3 py-2 text-xs font-semibold transition",
                        roleFilter === option.value
                          ? "bg-aei-navy text-white shadow-sm"
                          : "text-ink-500 hover:bg-slate-100 hover:text-ink-800",
                      )}
                    >
                      {option.label}
                    </Link>
                  ))}
                </div>
                <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
                  {(
                    [
                      { value: "all", label: "Semua Entitas" },
                      ...BUSINESS_ENTITIES.map((e) => ({ value: e, label: e })),
                    ] as const
                  ).map((option) => (
                    <Link
                      key={option.value}
                      href={buildHref(roleFilter, option.value as IndividualEntityFilter)}
                      className={cn(
                        "rounded-lg px-3 py-2 text-xs font-semibold transition",
                        entityFilter === option.value
                          ? "bg-aei-teal text-white shadow-sm"
                          : "text-ink-500 hover:bg-slate-100 hover:text-ink-800",
                      )}
                    >
                      {option.label}
                    </Link>
                  ))}
                </div>
              </>
            ) : null}
            <a href={exportHref} className="btn-primary">
              <Download className="h-4 w-4" />
              Ekspor CSV
            </a>
          </div>
        }
      />

      <section className="card mb-5 flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <form
          action="/kpi"
          method="get"
          className="flex flex-wrap items-center gap-2"
        >
          {user.role === "HOD" && roleFilter !== "all" ? (
            <input type="hidden" name="role" value={roleFilter} />
          ) : null}
          {user.role === "HOD" && entityFilter !== "all" ? (
            <input type="hidden" name="entity" value={entityFilter} />
          ) : null}
          <div className="relative">
            <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <input
              type="month"
              name="month"
              defaultValue={month}
              aria-label="Filter bulan KPI Individual"
              className="input w-[168px] pl-9"
            />
          </div>
          <button type="submit" className="btn-secondary px-3.5">
            Terapkan Bulan
          </button>
          <span className="pill bg-aei-navy text-white ring-aei-navy">
            {formatPeriodLabel(month)}
          </span>
        </form>
        <p className="flex items-start gap-1.5 text-[10px] leading-relaxed text-ink-400 sm:max-w-md">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          Scorecard v2.0: HIGHER_BETTER, LOWER_BETTER, BINARY_ZERO, GT_95. N/A
          beralasan dikeluarkan dari pembagi bobot; EMPTY tidak diberi skor 0.
        </p>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card relative overflow-hidden p-5">
          <div className="absolute inset-x-0 top-0 h-1 bg-aei-teal" />
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold text-ink-400">
                Rata-rata Weighted Score
              </p>
              <p className="mt-2 text-2xl font-bold tracking-tight text-aei-navy">
                {averageWeighted.toFixed(1)}
                <span className="ml-1 text-xs font-medium text-ink-400">
                  / 100
                </span>
              </p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E6F4F4] text-aei-teal ring-1 ring-inset ring-[#BFE3E4]">
              <Gauge className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-3 text-[11px] text-ink-400">
            Rata-rata scorecard individu dalam scope Anda
          </p>
        </div>

        <div className="card p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold text-ink-400">
                Anggota Termonitor
              </p>
              <p className="mt-2 text-2xl font-bold tracking-tight text-aei-navy">
                {scorecards.length}
              </p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-50 text-aei-navy ring-1 ring-inset ring-slate-200">
              <Users className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-3 text-[11px] text-ink-400">
            Sesuai cakupan role dan departemen Anda
          </p>
        </div>

        <div className="card p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold text-ink-400">
                KPI On Target
              </p>
              <p className="mt-2 text-2xl font-bold tracking-tight text-emerald-600">
                {totalOnTarget}
                <span className="ml-1 text-xs font-medium text-ink-400">
                  / {totalValidated} tervalidasi
                </span>
              </p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-inset ring-emerald-100">
              <CheckCircle2 className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-3 text-[11px] text-ink-400">
            {totalOffTarget} KPI off-target dalam scope
          </p>
        </div>

        <div className="card p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold text-ink-400">
                Rata-rata Coverage Validasi
              </p>
              <p className="mt-2 text-2xl font-bold tracking-tight text-aei-navy">
                {averageCoverage.toFixed(1)}
                <span className="ml-0.5 text-sm">%</span>
              </p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 ring-1 ring-inset ring-amber-100">
              <ShieldCheck className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-3 text-[11px] text-ink-400">
            Bobot tervalidasi ÷ bobot KPI applicable
          </p>
          <Progress
            value={averageCoverage}
            className="mt-2 h-1.5"
            barClassName="bg-aei-teal"
          />
        </div>
      </div>

      <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-[#BFE3E4] bg-[#F1F9F9] p-4 text-xs leading-relaxed text-ink-600">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-aei-teal" />
        <p>
          {user.role === "HOD"
            ? "HOD dapat menginput realisasi KPI SPV dan melihat seluruh scorecard Staff. Realisasi KPI Staff diinput oleh SPV."
            : user.role === "SPV"
              ? "SPV dapat menginput realisasi KPI Staff pada departemen yang dikelola. KPI milik sendiri hanya dapat dilihat dan tidak dapat diinput sendiri."
              : "Anda hanya dapat melihat KPI milik sendiri. Input realisasi dilakukan oleh SPV untuk Staff dan HOD untuk SPV."}
        </p>
      </div>

      {scorecards.length > 0 ? (
        <div className="mt-5 space-y-5">
          {scorecards.map((scorecard) => {
            const target = scorecard.user;
            const { summary } = scorecard;
            const canEdit = canInputIndividualKpi(
              user,
              target,
              managedDepartmentIds,
            );
            const tone = scoreTone(summary.weightedScore);

            return (
              <section
                key={target.id}
                className="card overflow-hidden"
              >
                <div className="flex flex-col gap-4 border-b border-slate-100 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex min-w-0 items-start gap-3">
                    <Avatar
                      name={target.name}
                      initials={initials(target.name)}
                      src={target.avatarUrl}
                      size="md"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-sm font-bold text-aei-navy">
                          {target.name}
                        </h2>
                        <span
                          className={cn(
                            "pill px-2 py-0.5 text-[10px]",
                            target.role === "SPV"
                              ? "bg-[#E6F4F4] text-aei-teal ring-[#BFE3E4]"
                              : "bg-slate-50 text-ink-600 ring-slate-200",
                          )}
                        >
                          {ROLE_LABELS[target.role]}
                        </span>
                        {target.entity ? (
                          <span
                            className={cn(
                              "pill px-2 py-0.5 text-[10px]",
                              target.entity === "AEI"
                                ? "bg-sky-50 text-sky-700 ring-sky-200"
                                : "bg-violet-50 text-violet-700 ring-violet-200",
                            )}
                          >
                            {target.entity}
                          </span>
                        ) : null}
                        <span className="pill bg-white px-2 py-0.5 text-[10px] text-ink-500 ring-slate-200">
                          {target.roleGroup
                            ? getKpiRoleGroupLabel(target.roleGroup, target.entity)
                            : "Grup belum terpetakan"}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-ink-400">
                        {target.scopeLabel}
                        {target.title ? ` · ${target.title}` : ""} ·{" "}
                        {target.email}
                      </p>
                      {canEdit ? (
                        <p className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-semibold text-aei-teal">
                          <ShieldCheck className="h-3 w-3" />
                          Anda dapat input/edit realisasi KPI anggota ini
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 lg:w-[420px]">
                    <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-2.5">
                      <p className="text-[9px] font-bold uppercase tracking-wider text-ink-400">
                        Weighted
                      </p>
                      <p className={cn("mt-1 text-lg font-bold", tone.text)}>
                        {summary.weightedScore.toFixed(1)}
                      </p>
                      <Progress
                        value={summary.weightedScore}
                        className="mt-1 h-1"
                        barClassName={tone.bar}
                      />
                    </div>
                    <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-2.5">
                      <p className="text-[9px] font-bold uppercase tracking-wider text-ink-400">
                        Coverage
                      </p>
                      <p className="mt-1 text-lg font-bold text-aei-navy">
                        {summary.coverage.toFixed(0)}%
                      </p>
                      <p className="mt-1 text-[9px] text-ink-400">
                        {summary.validatedWeight}/{summary.applicableWeight}{" "}
                        bobot
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-2.5">
                      <p className="text-[9px] font-bold uppercase tracking-wider text-ink-400">
                        On / Off
                      </p>
                      <p className="mt-1 text-lg font-bold text-ink-800">
                        <span className="text-emerald-600">
                          {summary.counts.onTarget}
                        </span>
                        <span className="mx-1 text-ink-300">/</span>
                        <span className="text-rose-600">
                          {summary.counts.offTarget}
                        </span>
                      </p>
                      <p className="mt-1 text-[9px] text-ink-400">
                        {summary.counts.empty} belum diisi
                      </p>
                    </div>
                  </div>
                </div>

                {scorecard.definitions.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[1080px]">
                      <thead className="border-b border-slate-100 bg-slate-50/60">
                        <tr>
                          <th className="table-head w-64">KPI Individual</th>
                          <th className="table-head">Target</th>
                          <th className="table-head">Bobot</th>
                          <th className="table-head">Realisasi</th>
                          <th className="table-head">Skor</th>
                          <th className="table-head">Skor Tertimbang</th>
                          <th className="table-head">Status</th>
                          <th className="table-head">Bukti & Catatan</th>
                          {canEdit ? (
                            <th className="table-head text-right">Aksi</th>
                          ) : null}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {summary.items.map((item) => (
                          <tr
                            key={item.definition.id}
                            className="hover:bg-slate-50/60"
                          >
                            <td className="table-cell max-w-[300px]">
                              <p className="text-xs font-bold text-ink-800">
                                {item.definition.name}
                              </p>
                              <p className="mt-1 text-[10px] text-ink-400">
                                {item.definition.pilar ?? "Tanpa Pilar"} ·{" "}
                                {item.definition.department ?? "-"}
                              </p>
                            </td>
                            <td className="table-cell">
                              <p className="text-xs font-semibold text-ink-700">
                                {item.definition.targetText}
                              </p>
                              <p className="mt-0.5 text-[10px] text-ink-400">
                                Nilai acuan: {formatNumber(item.targetValue)}
                              </p>
                            </td>
                            <td className="table-cell">
                              <span className="inline-flex rounded-lg bg-aei-navy px-2 py-1 text-[10px] font-bold text-white">
                                {item.weight}%
                              </span>
                            </td>
                            <td className="table-cell">
                              {item.status === "NA" ? (
                                <div>
                                  <p className="text-xs font-bold text-amber-700">
                                    N/A
                                  </p>
                                  {item.naReason ? (
                                    <p className="mt-0.5 max-w-[180px] text-[10px] leading-relaxed text-ink-400">
                                      {item.naReason}
                                    </p>
                                  ) : null}
                                </div>
                              ) : item.actualValue !== null ? (
                                <p className="text-xs font-bold text-ink-800">
                                  {formatNumber(item.actualValue)}
                                </p>
                              ) : (
                                <span className="text-xs text-ink-300">—</span>
                              )}
                            </td>
                            <td className="table-cell">
                              {item.score !== null ? (
                                <span
                                  className={cn(
                                    "inline-flex min-w-[48px] justify-center rounded-lg px-2 py-1 text-xs font-bold ring-1 ring-inset",
                                    item.status === "ON_TARGET"
                                      ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                                      : "bg-rose-50 text-rose-700 ring-rose-200",
                                  )}
                                >
                                  {item.score.toFixed(1)}
                                </span>
                              ) : (
                                <span className="text-xs text-ink-300">—</span>
                              )}
                            </td>
                            <td className="table-cell">
                              {item.weightedScore !== null ? (
                                <div>
                                  <span className="inline-flex min-w-[48px] justify-center rounded-lg bg-aei-navy px-2 py-1 text-xs font-bold text-white">
                                    {item.weightedScore.toFixed(1)}%
                                  </span>
                                  <p className="mt-0.5 text-[9px] text-ink-400">
                                    {(item.score ?? 0).toFixed(1)} × {item.weight}% ÷ 100
                                  </p>
                                </div>
                              ) : (
                                <span className="text-xs text-ink-300">—</span>
                              )}
                            </td>
                            <td className="table-cell">
                              <KpiStatusBadge status={item.status} />
                            </td>
                            <td className="table-cell max-w-[220px]">
                              {item.evidenceNote || item.evidenceUrl ? (
                                <div className="space-y-1">
                                  {item.evidenceNote ? (
                                    <p className="line-clamp-2 text-[10px] leading-relaxed text-ink-500">
                                      {item.evidenceNote}
                                    </p>
                                  ) : null}
                                  {item.evidenceUrl ? (
                                    <a
                                      href={item.evidenceUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-1 text-[10px] font-semibold text-aei-teal hover:underline"
                                    >
                                      <Link2 className="h-3 w-3" />
                                      Bukti pendukung
                                    </a>
                                  ) : null}
                                </div>
                              ) : (
                                <span className="text-[10px] text-ink-300">
                                  —
                                </span>
                              )}
                            </td>
                            {canEdit ? (
                              <td className="table-cell text-right">
                                <KpiEntryButton
                                  definition={{
                                    id: item.definition.id,
                                    name: item.definition.name,
                                    targetText: item.definition.targetText,
                                    targetValue: item.targetValue,
                                    scoringType: item.definition.scoringType,
                                    weight: item.weight,
                                    pilar: item.definition.pilar,
                                    department: item.definition.department,
                                  }}
                                  entry={
                                    item.entry
                                      ? {
                                          actualValue: item.actualValue,
                                          status: item.status,
                                          naReason: item.naReason,
                                          evidenceNote: item.evidenceNote,
                                          evidenceUrl: item.evidenceUrl,
                                        }
                                      : null
                                  }
                                  periodMonth={month}
                                  userId={target.id}
                                  targetName={target.name}
                                />
                              </td>
                            ) : null}
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="border-t-2 border-slate-200 bg-slate-50/80">
                        <tr>
                          <td
                            colSpan={2}
                            className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-ink-700"
                          >
                            Total
                          </td>
                          <td className="px-4 py-3 text-xs font-bold text-aei-navy">
                            {summary.applicableWeight}%
                          </td>
                          <td
                            colSpan={2}
                            className="px-4 py-3 text-[10px] text-ink-400"
                          >
                            bobot applicable
                          </td>
                          <td className="px-4 py-3">
                            <span className="inline-flex min-w-[48px] justify-center rounded-lg bg-emerald-600 px-2 py-1 text-xs font-bold text-white">
                              {summary.weightedTotal.toFixed(1)}%
                            </span>
                            <p className="mt-0.5 text-[9px] text-ink-400">
                              Σ skor tertimbang
                            </p>
                          </td>
                          <td
                            colSpan={canEdit ? 3 : 2}
                            className="px-4 py-3 text-[10px] leading-relaxed text-ink-500"
                          >
                            Weighted Score ternormalisasi:{" "}
                            <span className="font-bold text-ink-800">
                              {summary.weightedScore.toFixed(1)} / 100
                            </span>
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                ) : (
                  <div className="p-5">
                    <EmptyState
                      icon={BarChart3}
                      title="Belum ada definisi KPI untuk grup posisi ini"
                      description={
                        target.roleGroup
                          ? `Role group ${KPI_ROLE_GROUP_LABELS[target.roleGroup] ?? target.roleGroup} belum memiliki master KPI. Jalankan POST /api/kpi-master/seed.`
                          : "Departemen user belum dapat dipetakan ke role group KPI. Periksa departemen user."
                      }
                    />
                  </div>
                )}
              </section>
            );
          })}
        </div>
      ) : (
        <div className="card mt-5 p-5">
          <EmptyState
            icon={Users}
            title="Belum ada anggota dalam scope KPI Individual"
            description="Pastikan user aktif dan terpetakan ke departemen untuk menampilkan scorecard KPI."
          />
        </div>
      )}
    </div>
  );
}
