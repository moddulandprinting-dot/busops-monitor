import {
  AlertTriangle,
  Building2,
  CalendarDays,
  CheckCircle2,
  Download,
  Gauge,
  Info,
  Layers,
  Link2,
  ShieldCheck,
  Target,
  TrendingDown,
} from "lucide-react";

import { KpiEntryButton } from "@/components/kpi-entry-button";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { KpiStatusBadge } from "@/components/ui/kpi-status-badge";
import { Progress } from "@/components/ui/progress";
import { requireUser } from "@/lib/auth";
import { KPI_ROLE_GROUP_LABELS } from "@/lib/constants";
import {
  canInputDepartmentKpi,
  formatPeriodLabel,
  getDepartmentScorecard,
  normalizePeriodMonth,
} from "@/lib/kpi-data";

export const dynamic = "force-dynamic";

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

function formatNumber(value: number | null, digits = 2): string {
  if (value === null) return "—";
  if (Number.isInteger(value)) return String(value);
  return value.toLocaleString("id-ID", { maximumFractionDigits: digits });
}

export default async function KpiDepartmentPage({
  searchParams,
}: {
  searchParams?: { month?: string | string[] };
}) {
  const user = await requireUser();
  const month = normalizePeriodMonth(first(searchParams?.month));
  const { summary } = await getDepartmentScorecard(month);
  const canEdit = canInputDepartmentKpi(user);

  const counts = summary.counts;
  const pilarIcons = [ShieldCheck, Building2, Target];
  const pilarAccents = [
    "from-aei-navy to-[#24425f]",
    "from-aei-teal to-[#00a7ad]",
    "from-[#b45309] to-[#d97706]",
  ];

  return (
    <div>
      <PageHeader
        eyebrow="KPI Architecture v2.0 · Business Operations Workspace"
        title="KPI Department"
        description="Scorecard KPI Dept. Business Operation (gabungan seluruh Sub-Dept: Finance, Accounting, Tax, Warehouse), ringkasan tiga pilar strategis, dan prioritas tindak lanjut berdasarkan realisasi bulanan."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <form
              action="/kpi-department"
              method="get"
              className="flex items-center gap-2"
            >
              <div className="relative">
                <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
                <input
                  type="month"
                  name="month"
                  defaultValue={month}
                  aria-label="Filter bulan KPI Department"
                  className="input w-[168px] pl-9"
                />
              </div>
              <button type="submit" className="btn-secondary px-3.5">
                Terapkan
              </button>
            </form>
            <a
              href={`/api/kpi-department/export?month=${month}`}
              className="btn-primary"
            >
              <Download className="h-4 w-4" />
              Ekspor CSV
            </a>
          </div>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2 text-xs">
        <span className="pill bg-aei-navy text-white ring-aei-navy">
          <Building2 className="h-3 w-3" />
          Dept. Business Operation
        </span>
        <span className="pill bg-aei-teal/10 text-aei-teal ring-aei-teal/20">
          <CalendarDays className="h-3 w-3" />
          Periode {formatPeriodLabel(month)} ({month})
        </span>
        <span className="pill bg-white text-ink-600 ring-slate-200">
          <Layers className="h-3 w-3 text-aei-teal" />
          Total bobot {summary.totalWeight}%
        </span>
        {canEdit ? (
          <span className="pill bg-[#E6F4F4] text-aei-teal ring-[#BFE3E4]">
            <ShieldCheck className="h-3 w-3" />
            HOD: dapat input/edit realisasi
          </span>
        ) : (
          <span className="pill bg-slate-50 text-ink-500 ring-slate-200">
            <Info className="h-3 w-3" />
            Mode lihat · hanya HOD yang dapat input/edit realisasi
          </span>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card relative overflow-hidden p-5">
          <div className="absolute inset-x-0 top-0 h-1 bg-aei-teal" />
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold text-ink-400">
                Weighted KPI Score
              </p>
              <p className="mt-2 text-2xl font-bold tracking-tight text-aei-navy">
                {summary.weightedScore.toFixed(1)}
                <span className="ml-1 text-xs font-medium text-ink-400">
                  / 100
                </span>
              </p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E6F4F4] text-aei-teal ring-1 ring-inset ring-[#BFE3E4]">
              <Gauge className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-ink-400">
            Σ(skor × bobot) ÷ bobot applicable ({summary.applicableWeight}%)
          </p>
        </div>

        <div className="card p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold text-ink-400">
                KPI On Target
              </p>
              <p className="mt-2 text-2xl font-bold tracking-tight text-emerald-600">
                {counts.onTarget}
                <span className="ml-1 text-xs font-medium text-ink-400">
                  / {counts.validated} tervalidasi
                </span>
              </p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-inset ring-emerald-100">
              <CheckCircle2 className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-ink-400">
            KPI dengan skor 100 pada periode berjalan
          </p>
        </div>

        <div className="card p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold text-ink-400">
                KPI Off Target
              </p>
              <p className="mt-2 text-2xl font-bold tracking-tight text-rose-600">
                {counts.offTarget}
                <span className="ml-1 text-xs font-medium text-ink-400">
                  perlu tindak lanjut
                </span>
              </p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-100">
              <TrendingDown className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-ink-400">
            KPI tervalidasi dengan skor di bawah 100
          </p>
        </div>

        <div className="card p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold text-ink-400">
                Coverage Validasi
              </p>
              <p className="mt-2 text-2xl font-bold tracking-tight text-aei-navy">
                {summary.coverage.toFixed(1)}
                <span className="ml-0.5 text-sm">%</span>
              </p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 ring-1 ring-inset ring-amber-100">
              <ShieldCheck className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-ink-400">
            Bobot tervalidasi {summary.validatedWeight}% dari bobot applicable{" "}
            {summary.applicableWeight}%
          </p>
          <Progress
            value={summary.coverage}
            className="mt-2 h-1.5"
            barClassName="bg-aei-teal"
          />
        </div>
      </div>

      <section className="mt-6">
        <div className="mb-3 flex items-center gap-2">
          <Layers className="h-4 w-4 text-aei-teal" />
          <h2 className="text-sm font-bold text-aei-navy">
            Ringkasan 3 Pilar Strategis
          </h2>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-ink-500">
            {summary.pilarSummaries.length}
          </span>
        </div>

        {summary.pilarSummaries.length > 0 ? (
          <div className="grid gap-4 lg:grid-cols-3">
            {summary.pilarSummaries.map((pilar, index) => {
              const Icon = pilarIcons[index % pilarIcons.length];
              return (
                <div key={pilar.pilar} className="card overflow-hidden">
                  <div
                    className={`flex items-center justify-between bg-gradient-to-r px-4 py-3 text-white ${pilarAccents[index % pilarAccents.length]}`}
                  >
                    <div className="flex items-center gap-2">
                      <Icon className="h-4 w-4" />
                      <p className="text-xs font-bold">{pilar.pilar}</p>
                    </div>
                    <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold">
                      Bobot {pilar.applicableWeight}%
                    </span>
                  </div>
                  <div className="p-4">
                    <div className="flex items-end justify-between gap-3">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-400">
                          Weighted Score
                        </p>
                        <p className="mt-1 text-2xl font-bold text-aei-navy">
                          {pilar.weightedScore.toFixed(1)}
                          <span className="ml-1 text-[10px] font-medium text-ink-400">
                            / 100
                          </span>
                        </p>
                      </div>
                      <p className="text-[10px] font-semibold text-ink-500">
                        Coverage {pilar.coverage.toFixed(0)}%
                      </p>
                    </div>
                    <Progress
                      value={pilar.weightedScore}
                      className="mt-2 h-2"
                      barClassName="bg-aei-teal"
                    />
                    <div className="mt-3 flex flex-wrap gap-1.5 text-[10px]">
                      <span className="pill bg-emerald-50 text-emerald-700 ring-emerald-200">
                        On target {pilar.counts.onTarget}
                      </span>
                      <span className="pill bg-rose-50 text-rose-700 ring-rose-200">
                        Off target {pilar.counts.offTarget}
                      </span>
                      <span className="pill bg-slate-50 text-ink-500 ring-slate-200">
                        {pilar.counts.total} KPI
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="card p-5">
            <EmptyState
              icon={Layers}
              title="Belum ada master KPI Department"
              description="Jalankan POST /api/kpi-master/seed untuk mengisi 7 KPI Department 2027."
            />
          </div>
        )}
      </section>

      <section className="card mt-5 p-5">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-100">
              <AlertTriangle className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-aei-navy">
                Prioritas Tindak Lanjut
              </h2>
              <p className="mt-0.5 text-xs text-ink-400">
                Daftar KPI Department yang off-target dan perlu perhatian
                manajemen.
              </p>
            </div>
          </div>
          <span className="pill bg-rose-50 text-rose-700 ring-rose-200">
            {summary.followUps.length} KPI off-target
          </span>
        </div>

        {summary.followUps.length > 0 ? (
          <div className="grid gap-3 md:grid-cols-2">
            {summary.followUps.map((item) => (
              <div
                key={item.definition.id}
                className="rounded-xl border border-rose-100 bg-rose-50/40 p-3.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-ink-800">
                      {item.definition.name}
                    </p>
                    <p className="mt-1 text-[10px] text-ink-400">
                      Sub-Dept {item.definition.department ?? "-"} ·{" "}
                      {item.definition.pilar ?? "Tanpa Pilar"} · Bobot{" "}
                      {item.weight}%
                    </p>
                  </div>
                  <span className="shrink-0 rounded-lg bg-white px-2 py-1 text-xs font-bold text-rose-600 ring-1 ring-inset ring-rose-200">
                    {item.score?.toFixed(1) ?? "—"}
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-ink-500">
                  <span>
                    Realisasi:{" "}
                    <span className="font-semibold text-ink-700">
                      {formatNumber(item.actualValue)}
                    </span>
                  </span>
                  <span>
                    Target:{" "}
                    <span className="font-semibold text-ink-700">
                      {item.definition.targetText}
                    </span>
                  </span>
                  <span>
                    Gap:{" "}
                    <span className="font-semibold text-rose-600">
                      {(100 - (item.score ?? 0)).toFixed(1)} poin
                    </span>
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={CheckCircle2}
            title="Tidak ada KPI off-target"
            description="Belum ada realisasi off-target pada periode ini, atau seluruh KPI belum diisi."
          />
        )}
      </section>

      <section className="card mt-5 overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-aei-teal" />
            <h2 className="text-sm font-bold text-aei-navy">
              Scorecard KPI Department
            </h2>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-ink-500">
              {summary.items.length} KPI
            </span>
          </div>
          <p className="flex items-center gap-1.5 text-[10px] font-medium text-ink-400">
            <Info className="h-3.5 w-3.5" />
            KPI N/A beralasan dikeluarkan dari pembagi bobot; EMPTY tidak diberi
            skor 0
          </p>
        </div>

        {summary.items.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1180px]">
              <thead className="border-b border-slate-100 bg-slate-50/60">
                <tr>
                  <th className="table-head w-64">KPI</th>
                  <th className="table-head">Sub-Dept</th>
                  <th className="table-head">Target</th>
                  <th className="table-head">Bobot</th>
                  <th className="table-head">Realisasi</th>
                  <th className="table-head">Skor</th>
                  <th className="table-head">Status</th>
                  <th className="table-head">Bukti & Catatan</th>
                  <th className="table-head text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {summary.items.map((item) => (
                  <tr key={item.definition.id} className="hover:bg-slate-50/60">
                    <td className="table-cell max-w-[300px]">
                      <p className="text-xs font-bold text-ink-800">
                        {item.definition.name}
                      </p>
                      <p className="mt-1 text-[10px] text-ink-400">
                        {item.definition.pilar ?? "Tanpa Pilar"} ·{" "}
                        {KPI_ROLE_GROUP_LABELS[item.definition.roleGroup] ??
                          item.definition.roleGroup}
                      </p>
                    </td>
                    <td className="table-cell">
                      <span className="text-xs font-semibold text-ink-700">
                        {item.definition.department ?? "-"}
                      </span>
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
                          <p className="text-xs font-bold text-amber-700">N/A</p>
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
                          className={`inline-flex min-w-[48px] justify-center rounded-lg px-2 py-1 text-xs font-bold ring-1 ring-inset ${
                            item.status === "ON_TARGET"
                              ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                              : "bg-rose-50 text-rose-700 ring-rose-200"
                          }`}
                        >
                          {item.score.toFixed(1)}
                        </span>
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
                        <span className="text-[10px] text-ink-300">—</span>
                      )}
                    </td>
                    <td className="table-cell text-right">
                      {canEdit ? (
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
                          targetName="Dept. Business Operation"
                          hideEvidenceUrl
                        />
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-medium text-ink-400">
                          <ShieldCheck className="h-3 w-3" />
                          Read only
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-5">
            <EmptyState
              icon={Building2}
              title="Belum ada definisi KPI Department"
              description="Master KPI 2027 belum di-seed. Panggil endpoint POST /api/kpi-master/seed untuk mengisi 7 KPI Department."
            />
          </div>
        )}
      </section>
    </div>
  );
}
