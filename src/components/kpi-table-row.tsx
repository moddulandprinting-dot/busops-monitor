"use client";

import { Link2, ShieldCheck } from "lucide-react";
import { useState } from "react";

import { KpiEntryButton } from "@/components/kpi-entry-button";
import { KpiStatusBadge } from "@/components/ui/kpi-status-badge";
import {
  KPI_ROLE_GROUP_LABELS,
  type KpiEntryStatus,
  type KpiScoringType,
} from "@/lib/constants";
import { cn } from "@/lib/utils";

function formatNumber(value: number | null, digits = 2): string {
  if (value === null) return "—";
  if (Number.isInteger(value)) return String(value);
  return value.toLocaleString("id-ID", { maximumFractionDigits: digits });
}

type KpiEntryRow = {
  actualValue: number | null;
  status: KpiEntryStatus;
  naReason: string | null;
  evidenceNote: string | null;
  evidenceUrl: string | null;
};

type KpiDefinitionBase = {
  id: number;
  name: string;
  targetText: string;
  scoringType: KpiScoringType;
  pilar: string | null;
  department: string | null;
};

function entryButtonProps(
  definition: KpiDefinitionBase,
  weight: number,
  targetValue: number,
) {
  return {
    id: definition.id,
    name: definition.name,
    targetText: definition.targetText,
    targetValue,
    scoringType: definition.scoringType,
    weight,
    pilar: definition.pilar,
    department: definition.department,
  };
}

function EvidenceCell({
  evidenceNote,
  evidenceUrl,
}: {
  evidenceNote: string | null;
  evidenceUrl: string | null;
}) {
  if (!evidenceNote && !evidenceUrl) {
    return <span className="text-[10px] text-ink-300">—</span>;
  }

  return (
    <div className="space-y-1">
      {evidenceNote ? (
        <p className="line-clamp-2 text-[10px] leading-relaxed text-ink-500">
          {evidenceNote}
        </p>
      ) : null}
      {evidenceUrl ? (
        <a
          href={evidenceUrl}
          target="_blank"
          rel="noreferrer"
          onClick={(event) => event.stopPropagation()}
          className="inline-flex items-center gap-1 text-[10px] font-semibold text-aei-teal hover:underline"
        >
          <Link2 className="h-3 w-3" />
          Bukti pendukung
        </a>
      ) : null}
    </div>
  );
}

export type KpiDepartmentRowItem = {
  definition: KpiDefinitionBase & {
    roleGroup: string;
  };
  targetValue: number;
  weight: number;
  actualValue: number | null;
  status: KpiEntryStatus;
  naReason: string | null;
  score: number | null;
  evidenceNote: string | null;
  evidenceUrl: string | null;
  entry: KpiEntryRow | null;
};

export function KpiDepartmentRow({
  item,
  periodMonth,
  canEdit,
}: {
  item: KpiDepartmentRowItem;
  periodMonth: string;
  canEdit: boolean;
}) {
  const [open, setOpen] = useState(false);

  return (
    <tr
      onClick={canEdit ? () => setOpen(true) : undefined}
      className={`transition-colors hover:bg-slate-50/60 ${
        canEdit ? "cursor-pointer" : ""
      }`}
    >
      <td className="table-cell max-w-[300px]">
        <p className="text-xs font-bold text-ink-800">{item.definition.name}</p>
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
        <EvidenceCell
          evidenceNote={item.evidenceNote}
          evidenceUrl={item.evidenceUrl}
        />
      </td>
      <td className="table-cell text-right">
        {canEdit ? (
          <div onClick={(event) => event.stopPropagation()}>
            <KpiEntryButton
              definition={entryButtonProps(
                item.definition,
                item.weight,
                item.targetValue,
              )}
              entry={item.entry}
              periodMonth={periodMonth}
              targetName="Dept. Business Operation"
              hideEvidenceUrl
              open={open}
              onOpenChange={setOpen}
            />
          </div>
        ) : (
          <span className="inline-flex items-center gap-1 text-[10px] font-medium text-ink-400">
            <ShieldCheck className="h-3 w-3" />
            Read only
          </span>
        )}
      </td>
    </tr>
  );
}

export type KpiIndividualRowItem = {
  definition: KpiDefinitionBase;
  targetValue: number;
  weight: number;
  actualValue: number | null;
  status: KpiEntryStatus;
  naReason: string | null;
  score: number | null;
  weightedScore: number | null;
  evidenceNote: string | null;
  evidenceUrl: string | null;
  entry: KpiEntryRow | null;
};

export function KpiIndividualRow({
  item,
  periodMonth,
  canEdit,
  userId,
  targetName,
}: {
  item: KpiIndividualRowItem;
  periodMonth: string;
  canEdit: boolean;
  userId: number;
  targetName: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <tr
      onClick={canEdit ? () => setOpen(true) : undefined}
      className={`transition-colors hover:bg-slate-50/60 ${
        canEdit ? "cursor-pointer" : ""
      }`}
    >
      <td className="table-cell max-w-[300px]">
        <p className="text-xs font-bold text-ink-800">{item.definition.name}</p>
        <p className="mt-1 text-[10px] text-ink-400">
          {item.definition.pilar ?? "Tanpa Pilar"} · Sub-Dept{" "}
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
        <EvidenceCell
          evidenceNote={item.evidenceNote}
          evidenceUrl={item.evidenceUrl}
        />
      </td>
      {canEdit ? (
        <td className="table-cell text-right">
          <div onClick={(event) => event.stopPropagation()}>
            <KpiEntryButton
              definition={entryButtonProps(
                item.definition,
                item.weight,
                item.targetValue,
              )}
              entry={item.entry}
              periodMonth={periodMonth}
              userId={userId}
              targetName={targetName}
              open={open}
              onOpenChange={setOpen}
            />
          </div>
        </td>
      ) : null}
    </tr>
  );
}
