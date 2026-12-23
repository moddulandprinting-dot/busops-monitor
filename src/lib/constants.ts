export const APP_NAME = "Business Operations Workspace";
export const APP_DEPARTMENT = "Dept. Business Operation";
export const APP_LEGAL_ENTITY = "PT Anemone Educipta Investa";
export const APP_SUBTITLE = `${APP_DEPARTMENT} • ${APP_LEGAL_ENTITY}`;

export const SUB_DEPARTMENT_LABEL = "Sub-Dept";
export const SUB_DEPARTMENT_HINT = "Dept. Business Operation";
export const SUB_DEPARTMENT_NAMES = [
  "Finance",
  "Accounting",
  "Tax",
  "Warehouse",
] as const;

export const ROLES = ["HOD", "SPV", "STAFF"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  HOD: "Head of Department",
  SPV: "Supervisor",
  STAFF: "Staff",
};

export const BUSINESS_ENTITIES = ["AEI", "EPIC"] as const;
export type BusinessEntity = (typeof BUSINESS_ENTITIES)[number];

export const BUSINESS_ENTITY_LABELS: Record<BusinessEntity, string> = {
  AEI: "AEI",
  EPIC: "EPIC",
};

export const KPI_SCOPES = ["DEPARTMENT", "INDIVIDUAL"] as const;
export type KpiScope = (typeof KPI_SCOPES)[number];

export const KPI_SCORING_TYPES = [
  "HIGHER_BETTER",
  "LOWER_BETTER",
  "BINARY_ZERO",
  "GT_95",
] as const;
export type KpiScoringType = (typeof KPI_SCORING_TYPES)[number];

export const KPI_ENTRY_STATUSES = [
  "ON_TARGET",
  "OFF_TARGET",
  "PENDING_REVIEW",
  "EMPTY",
  "NA",
] as const;
export type KpiEntryStatus = (typeof KPI_ENTRY_STATUSES)[number];

export const KPI_ENTRY_STATUS_LABELS: Record<KpiEntryStatus, string> = {
  ON_TARGET: "On Target",
  OFF_TARGET: "Off Target",
  PENDING_REVIEW: "Menunggu Review",
  EMPTY: "Belum Diisi",
  NA: "N/A",
};

export const KPI_SCORING_TYPE_LABELS: Record<KpiScoringType, string> = {
  HIGHER_BETTER: "Semakin tinggi semakin baik",
  LOWER_BETTER: "Semakin rendah semakin baik",
  BINARY_ZERO: "Nol = 100%, selain nol = 0%",
  GT_95: "Harus di atas 95%",
};

export const KPI_ROLE_GROUP_LABELS: Record<string, string> = {
  DEPT: "KPI Department",
  SPV_FINANCE: "Finance Supervisor",
  SPV_WAREHOUSE: "Warehouse Supervisor",
  STAFF_ACCOUNTING: "Staff Accounting",
  STAFF_FINANCE: "Staff Finance",
  STAFF_TAX: "Staff Tax",
  STAFF_WAREHOUSE: "Staff Warehouse",
};

export function getKpiRoleGroupLabel(
  roleGroup: string,
  entity?: BusinessEntity | null,
): string {
  const base = KPI_ROLE_GROUP_LABELS[roleGroup] ?? roleGroup;
  if (entity && (roleGroup === "SPV_FINANCE" || roleGroup === "SPV_WAREHOUSE")) {
    return `${base} – ${entity}`;
  }
  return base;
}

export const KPI_PILARS = [
  "Kontrol & Standarisasi Mutu",
  "Penambahan Outlet",
  "Kepuasan Pelanggan",
] as const;

export const DEFAULT_KPI_PERIOD = "2027-01";

export const TASK_STATUSES = [
  "todo",
  "in_progress",
  "submitted",
  "approved",
  "revision",
] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  todo: "To Do",
  in_progress: "In Progress",
  submitted: "Submitted",
  approved: "Approved",
  revision: "Revisi",
};

export const TASK_PRIORITIES = ["deep", "batch"] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

/** Nilai prioritas lama yang masih tersimpan di database. */
export type LegacyTaskPriority = "low" | "medium" | "high";

export const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
  deep: "Deep Work",
  batch: "Batch Work",
};

/**
 * Kompatibilitas data lama tanpa mengubah isi database:
 * High -> Deep Work, Medium/Low -> Batch Work.
 */
export function normalizeTaskPriority(
  value: string | null | undefined,
): TaskPriority {
  if (value === "deep" || value === "high") return "deep";
  return "batch";
}

export const DAY_LABELS = [
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
] as const;

export const WEEK_OPTIONS = [1, 2, 3, 4] as const;
export type WeekNumber = (typeof WEEK_OPTIONS)[number];

export const COMPLETION_WEIGHTS: Record<TaskStatus, number> = {
  approved: 100,
  submitted: 80,
  in_progress: 35,
  todo: 0,
  revision: 35,
};
