import { APP_NAME, APP_SUBTITLE } from "@/lib/constants";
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
    mark: "w-[150px]",
    title: "text-[13px]",
    subtitle: "text-[8px] tracking-[0.14em]",
    gap: "gap-2",
    tile: "p-1.5",
  },
  lg: {
    mark: "w-[210px]",
    title: "text-lg",
    subtitle: "text-[10px] tracking-[0.18em]",
    gap: "gap-3",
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
    <span
      className={cn(
        "inline-flex",
        showText ? "flex-col items-start" : "items-center",
        dimension.gap,
        className,
      )}
    >
      {onDark ? (
        <span
          className={cn(
            "inline-flex shrink-0 items-center justify-center rounded-xl bg-white shadow-sm",
            dimension.tile,
          )}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo-busops.png"
            alt="Business Operations Workspace"
            className={cn("h-auto object-contain", dimension.mark)}
          />
        </span>
      ) : (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src="/logo-busops.png"
          alt="Business Operations Workspace"
          className={cn("h-auto shrink-0 object-contain", dimension.mark)}
        />
      )}

      {showText ? (
        <span className="min-w-0">
          <span
            className={cn(
              "block font-bold leading-tight",
              dimension.title,
              onDark ? "text-white" : "text-aei-navy",
            )}
          >
            {APP_NAME}
          </span>
          {showSubtitle ? (
            <span
              className={cn(
                "mt-1 block font-semibold uppercase leading-snug",
                dimension.subtitle,
                onDark ? "text-white/55" : "text-slate-500",
              )}
            >
              {APP_SUBTITLE}
            </span>
          ) : null}
        </span>
      ) : null}
    </span>
  );
}
