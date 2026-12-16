import type { TaskStatus } from "@/lib/constants";
import { COMPLETION_WEIGHTS } from "@/lib/constants";

export type KpiTaskInput = {
  status: TaskStatus;
  onTime: boolean | null;
  qualityScore: number | null;
};

export type KpiResult = {
  totalTasks: number;
  approvedTasks: number;
  reviewedTasks: number;
  completionRate: number;
  onTimeRate: number;
  qualityScore: number;
  finalScore: number;
};

function average(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((total, value) => total + value, 0) / values.length;
}

/**
 * Skor Akhir = 50% Completion Rate + 30% On-Time Delivery + 20% Quality.
 * Completion Rate adalah rata-rata bobot status seluruh tugas.
 * On-Time dan Quality dihitung dari tugas yang sudah direview.
 */
export function calculateKpi(tasks: KpiTaskInput[]): KpiResult {
  const totalTasks = tasks.length;
  const approvedTasks = tasks.filter((task) => task.status === "approved").length;
  const reviewed = tasks.filter(
    (task) => task.status === "approved" || task.status === "revision",
  );

  const completionRate =
    totalTasks === 0
      ? 0
      : average(tasks.map((task) => COMPLETION_WEIGHTS[task.status]));

  const onTimeRate =
    reviewed.length === 0
      ? 0
      : (reviewed.filter((task) => task.onTime === true).length /
          reviewed.length) *
        100;

  const qualityScore = average(
    reviewed
      .map((task) => task.qualityScore)
      .filter((score): score is number => typeof score === "number"),
  );

  const finalScore =
    completionRate * 0.5 + onTimeRate * 0.3 + qualityScore * 0.2;

  const round = (value: number) => Math.round(value * 10) / 10;

  return {
    totalTasks,
    approvedTasks,
    reviewedTasks: reviewed.length,
    completionRate: round(completionRate),
    onTimeRate: round(onTimeRate),
    qualityScore: round(qualityScore),
    finalScore: round(finalScore),
  };
}
