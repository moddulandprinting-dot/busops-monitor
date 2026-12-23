import type { TaskPriority, TaskStatus } from "@/lib/constants";
import {
  TASK_PRIORITY_LABELS,
  TASK_STATUS_LABELS,
  normalizeTaskPriority,
} from "@/lib/constants";
import { cn } from "@/lib/utils";

const statusStyles: Record<TaskStatus, string> = {
  todo: "bg-slate-50 text-slate-600 ring-slate-200",
  in_progress: "bg-blue-50 text-blue-700 ring-blue-200",
  submitted: "bg-amber-50 text-amber-700 ring-amber-200",
  approved: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  revision: "bg-rose-50 text-rose-700 ring-rose-200",
};

const priorityStyles: Record<TaskPriority, string> = {
  deep: "bg-aei-navy/10 text-aei-navy ring-aei-navy/20",
  batch: "bg-slate-100 text-slate-700 ring-slate-200",
};

export function StatusBadge({
  status,
  dot = true,
}: {
  status: TaskStatus;
  dot?: boolean;
}) {
  return (
    <span className={cn("pill", statusStyles[status])}>
      {dot ? <span className="h-1.5 w-1.5 rounded-full bg-current" /> : null}
      {TASK_STATUS_LABELS[status]}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: TaskPriority }) {
  const normalized = normalizeTaskPriority(priority);
  return (
    <span className={cn("pill", priorityStyles[normalized])}>
      {TASK_PRIORITY_LABELS[normalized]}
    </span>
  );
}
