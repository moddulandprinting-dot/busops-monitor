export const ROLES = ["HOD", "SPV", "STAFF"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  HOD: "Head of Department",
  SPV: "Supervisor",
  STAFF: "Staff",
};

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

export const TASK_PRIORITIES = ["low", "medium", "high"] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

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

export const DEMO_ACCOUNTS = [
  {
    name: "Bapak Hendra Wijaya",
    role: "HOD" as const,
    email: "hendra.wijaya@corp.id",
    password: "123456",
    department: "Semua Departemen",
  },
  {
    name: "Ibu Clarissa Putri",
    role: "SPV" as const,
    email: "clarissa.fin@corp.id",
    password: "123456",
    department: "Finance & Tax",
  },
  {
    name: "Bapak Dimas Pratama",
    role: "SPV" as const,
    email: "dimas.acc@corp.id",
    password: "123456",
    department: "Accounting",
  },
  {
    name: "Bapak Bagus Santoso",
    role: "SPV" as const,
    email: "bagus.wh@corp.id",
    password: "123456",
    department: "Warehouse",
  },
  {
    name: "Sari Rahmawati",
    role: "STAFF" as const,
    email: "sari.fin@corp.id",
    password: "123456",
    department: "Finance",
  },
];
