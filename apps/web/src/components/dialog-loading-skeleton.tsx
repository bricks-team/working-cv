import { Skeleton } from "@working-cv/design-system";

export function DialogLoadingSkeleton({
  label,
  visible = true,
}: {
  readonly label: string;
  readonly visible?: boolean;
}) {
  if (!visible) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-overlay grid place-items-center p-dimension-4">
      <output
        aria-busy="true"
        aria-label={label}
        className="w-full max-w-sm flex flex-col gap-dimension-3 rounded-container border border-border bg-background-layer p-dimension-5 shadow-elevation-raised"
      >
        <Skeleton className="h-5 w-1/2" />
        <Skeleton className="h-12 w-full" />
      </output>
    </div>
  );
}
