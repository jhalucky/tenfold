import { cn } from "@/lib/utils";

export function BrandLogo({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  const imgClass = compact
    ? "h-full w-auto object-contain"
    : "h-full w-auto max-w-[11rem] object-contain object-left";

  return (
    <span className={cn("inline-flex h-8 items-center", className)}>
      {/* Brand lockup must swap with the html.dark class; next/image is not needed for local PNGs. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={compact ? "/assets/brand/mark-light.png" : "/assets/brand/logo-light.png"}
        alt="Tenfold"
        className={cn(imgClass, "dark:hidden")}
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={compact ? "/assets/brand/mark-dark.png" : "/assets/brand/logo-dark.png"}
        alt=""
        aria-hidden
        className={cn(imgClass, "hidden dark:block")}
      />
    </span>
  );
}
