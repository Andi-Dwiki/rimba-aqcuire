import { cn } from "@/lib/utils";

/** Saxon City skyline mark — three towers of increasing height. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden
      className={cn("size-7 shrink-0", className)}
    >
      <rect x="1" y="1" width="30" height="30" rx="4" className="fill-primary" />
      <g className="fill-primary-foreground">
        <rect x="6" y="18" width="5" height="9" rx="0.6" />
        <rect x="13.5" y="12" width="5" height="15" rx="0.6" />
        <rect x="21" y="6" width="5" height="21" rx="0.6" />
      </g>
      <g className="fill-primary" opacity="0.55">
        <rect x="7.4" y="20" width="2.2" height="1.4" />
        <rect x="14.9" y="14" width="2.2" height="1.4" />
        <rect x="22.4" y="8" width="2.2" height="1.4" />
      </g>
    </svg>
  );
}
