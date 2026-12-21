import type { KpiEntryStatus } from "@/lib/constants";
import { KPI_ENTRY_STATUS_LABELS } from "@/lib/constants";
import { cn } from "@/lib/utils";

const statusStyles: Record<KpiEntryStatus, string> = {
  ON_TARGET: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  OFF_TARGET: "bg-rose-50 text-rose-700 ring-rose-200",
  PENDING_REVIEW: "bg-blue-50 text-blue-700 ring-blue-200",
  EMPTY: "bg-slate-50 text-slate-600 ring-slate-200",
  NA: "bg-amber-50 text-amber-700 ring-amber-200",
};

export function KpiStatusBadge({ status }: { status: KpiEntryStatus }) {
  return (
    <span className={cn("pill", statusStyles[status])}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {KPI_ENTRY_STATUS_LABELS[status]}
    </span>
  );
}
