import { cn } from "@/lib/utils";
import { getAvatarPresetClass } from "@/lib/avatar-presets";

export { AVATAR_PRESETS } from "@/lib/avatar-presets";

const avatarColors = [
  "bg-brand-100 text-brand-700",
  "bg-emerald-100 text-emerald-700",
  "bg-amber-100 text-amber-700",
  "bg-violet-100 text-violet-700",
  "bg-rose-100 text-rose-700",
  "bg-cyan-100 text-cyan-700",
];

function getAvatarColorClass(name: string): string {
  const colorIndex =
    Array.from(name).reduce((sum, character) => sum + character.charCodeAt(0), 0) %
    avatarColors.length;
  return avatarColors[colorIndex];
}

export function Avatar({
  name,
  initials,
  src,
  size = "md",
  className,
}: {
  name: string;
  initials: string;
  src?: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const sizeClass = cn(
    "shrink-0 rounded-full",
    size === "sm" && "h-8 w-8 text-[11px]",
    size === "md" && "h-10 w-10 text-xs",
    size === "lg" && "h-12 w-12 text-sm",
  );

  const isImage = Boolean(
    src && (src.startsWith("data:image/") || src.startsWith("http")),
  );

  if (src && isImage) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={name}
        className={cn(sizeClass, "object-cover ring-1 ring-slate-200", className)}
      />
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center justify-center font-bold",
        sizeClass,
        getAvatarPresetClass(src) ?? getAvatarColorClass(name),
        className,
      )}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}
