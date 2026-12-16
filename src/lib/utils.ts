export function cn(
  ...classes: Array<string | false | null | undefined>
): string {
  return classes.filter(Boolean).join(" ");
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
  const value = typeof date === "string" ? new Date(`${date}T00:00:00`) : date;
  if (Number.isNaN(value.getTime())) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(value);
}

export function formatDateShort(date: string | Date | null | undefined): string {
  if (!date) return "—";
  const value = typeof date === "string" ? new Date(`${date}T00:00:00`) : date;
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
