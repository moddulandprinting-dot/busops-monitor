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
          onDark && cn("rounded-xl bg-white shadow-sm", dimension.tile),
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/logo-aei.png"
          alt="PT. Anemone Educipta Investa"
          className={cn("object-contain", dimension.mark)}
        />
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
