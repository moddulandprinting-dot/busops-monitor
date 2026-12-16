import { cn } from "@/lib/utils";

type LogoSize = "sm" | "lg";

const sizes: Record<
  LogoSize,
  {
    mark: string;
    title: string;
    subtitle: string;
    gap: string;
    tile: string;
  }
> = {
  sm: {
    mark: "h-9 w-9",
    title: "text-[13px]",
    subtitle: "text-[8px] tracking-[0.16em]",
    gap: "gap-2.5",
    tile: "p-1",
  },
  lg: {
    mark: "h-14 w-14",
    title: "text-lg",
    subtitle: "text-[10px] tracking-[0.2em]",
    gap: "gap-3.5",
    tile: "p-1.5",
  },
};

export function AeiLogo({
  size = "sm",
  showText = false,
  onDark = false,
  showSubtitle = true,
  className,
}: {
  size?: LogoSize;
  showText?: boolean;
  onDark?: boolean;
  showSubtitle?: boolean;
  className?: string;
}) {
  const dimension = sizes[size];

  return (
    <span className={cn("inline-flex items-center", dimension.gap, className)}>
      <span
        className={cn(
          "inline-flex shrink-0 items-center justify-center",
          dimension.mark,
          onDark && cn("rounded-xl bg-white shadow-sm", dimension.tile),
        )}
      >
        <svg
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-full w-full"
          aria-hidden="true"
        >
          {/* Huruf A geometris */}
          <path d="M32 3L54 35H43.5L32 16L20.5 35H10L32 3Z" fill="#00A8B5" />
          <path d="M22.5 24H41.5L45.5 31H18.5L22.5 24Z" fill="#00A8B5" />

          {/* Buku terbuka dengan bintang sebagai negative space */}
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M5 32C15 28 25 30 32 36C39 30 49 28 59 32V52C48 48 39 50 32 56C25 50 16 48 5 52V32ZM32 35L35.8 40.8L42.5 42.8L37.8 47.4L39 54.2L32 50.8L25 54.2L26.2 47.4L21.5 42.8L28.2 40.8L32 35Z"
            fill="#17113B"
          />
        </svg>
      </span>

      {showText ? (
        <span className="min-w-0">
          <span
            className={cn(
              "block truncate font-bold leading-tight",
              dimension.title,
              onDark ? "text-white" : "text-aei-navy",
            )}
          >
            Anemone Educipta Investa
          </span>
          {showSubtitle ? (
            <span
              className={cn(
                "mt-0.5 block truncate font-semibold uppercase",
                dimension.subtitle,
                onDark ? "text-white/55" : "text-slate-500",
              )}
            >
              Franchise Management
            </span>
          ) : null}
        </span>
      ) : null}
    </span>
  );
}
