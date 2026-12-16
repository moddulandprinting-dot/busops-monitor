import { cn } from "@/lib/utils";

const avatarColors = [
  "bg-brand-100 text-brand-700",
  "bg-emerald-100 text-emerald-700",
  "bg-amber-100 text-amber-700",
  "bg-violet-100 text-violet-700",
  "bg-rose-100 text-rose-700",
  "bg-cyan-100 text-cyan-700",
];

export function Avatar({
  name,
  initials,
  size = "md",
  className,
}: {
  name: string;
  initials: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const colorIndex =
    Array.from(name).reduce((sum, character) => sum + character.charCodeAt(0), 0) %
    avatarColors.length;

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-bold",
        size === "sm" && "h-8 w-8 text-[11px]",
        size === "md" && "h-10 w-10 text-xs",
        size === "lg" && "h-12 w-12 text-sm",
        avatarColors[colorIndex],
        className,
      )}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}
