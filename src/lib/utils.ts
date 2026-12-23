export function cn(
  ...classes: Array<string | false | null | undefined>
): string {
  return classes.filter(Boolean).join(" ");
}

const INTERACTIVE_SELECTOR =
  "a, button, input, select, textarea, label, [role='button'], [contenteditable='true']";

/**
 * True bila event berasal dari elemen interaktif (link, tombol, input, dsb).
 * Dipakai handler baris tabel agar klik pada aksi di dalam baris tidak ikut
 * memicu aksi tingkat baris (mis. membuka modal).
 */
export function isInteractiveTarget(target: EventTarget | null): boolean {
  return (
    target instanceof Element && target.closest(INTERACTIVE_SELECTOR) !== null
  );
}

export function initials(name: string): string {
  return name
    .replace(/^(Bapak|Ibu|Mr|Mrs|Ms)\.?\s+/i, "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function formatDate(date: string | Date | null | undefined): string {
  if (!date) return "—";
  const value =
    typeof date === "string"
      ? new Date(date.length <= 10 ? `${date}T00:00:00` : date)
      : date;
  if (Number.isNaN(value.getTime())) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(value);
}

export function formatDateShort(date: string | Date | null | undefined): string {
  if (!date) return "—";
  const value =
    typeof date === "string"
      ? new Date(date.length <= 10 ? `${date}T00:00:00` : date)
      : date;
  if (Number.isNaN(value.getTime())) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
  }).format(value);
}

export function getWeekOfMonth(date = new Date()): number {
  return Math.min(4, Math.ceil(date.getDate() / 7));
}

export function getDueDate(week: number, dayOfWeek: number): string {
  const now = new Date();
  const date = new Date(now.getFullYear(), now.getMonth(), (week - 1) * 7 + dayOfWeek);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getWeekRangeLabel(week: number): string {
  const start = getDueDate(week, 1);
  const end = getDueDate(week, 6);
  return `${formatDateShort(start)} – ${formatDateShort(end)}`;
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function todayIsoDate(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function currentPeriodMonth(date = new Date()): string {
  return todayIsoDate(date).slice(0, 7);
}

export function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00`);
  return !Number.isNaN(parsed.getTime());
}

export type DeadlineTone = "overdue" | "today" | "soon" | "normal";

export type DeadlineInfo = {
  tone: DeadlineTone;
  days: number;
  label: string;
};

/**
 * Menentukan warna/urgensi deadline relatif terhadap hari ini.
 * `days` negatif berarti sudah melewati tenggat.
 */
export function getDeadlineInfo(
  dueDate: string,
  now = new Date(),
): DeadlineInfo {
  const due = new Date(`${dueDate}T00:00:00`);
  if (Number.isNaN(due.getTime())) {
    return { tone: "normal", days: 0, label: formatDateShort(dueDate) };
  }

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.round((due.getTime() - today.getTime()) / 86_400_000);

  if (days < 0) {
    return {
      tone: "overdue",
      days,
      label: `Overdue ${Math.abs(days)} hari`,
    };
  }
  if (days === 0) return { tone: "today", days, label: "Deadline hari ini" };
  if (days === 1) return { tone: "soon", days, label: "Deadline besok" };
  if (days <= 2) {
    return { tone: "soon", days, label: `Deadline ${days} hari lagi` };
  }
  return { tone: "normal", days, label: `Due ${formatDateShort(dueDate)}` };
}

export const DEADLINE_TONE_CLASSES: Record<DeadlineTone, string> = {
  overdue: "bg-rose-50 text-rose-700 ring-rose-200",
  today: "bg-rose-50 text-rose-700 ring-rose-200",
  soon: "bg-amber-50 text-amber-700 ring-amber-200",
  normal: "bg-slate-50 text-ink-500 ring-slate-200",
};
