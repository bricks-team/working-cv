import { WorkingCvWordmark } from "@working-cv/icon";
import { Skeleton } from "@working-cv/design-system";

interface DashboardSkeletonProps {
  loadingLabel: string;
  sectionsLabel: string;
}

export function DashboardSkeleton({ loadingLabel, sectionsLabel }: DashboardSkeletonProps) {
  return (
    <div className="flex h-dvh w-screen overflow-hidden bg-background-layer text-foreground-neutral">
      <output aria-busy="true" aria-label={loadingLabel} className="sr-only">
        {loadingLabel}
      </output>
      <nav
        aria-label={sectionsLabel}
        className="hidden h-full w-side-navigation-width-expanded shrink-0 flex-col border-r border-stroke-neutral-muted bg-background-side-navigation md:flex"
      >
        <div className="flex flex-col gap-3 p-2">
          <div className="flex h-10 items-center px-2 pr-12">
            <WorkingCvWordmark className="h-3 w-auto" />
          </div>
          <div className="flex h-11 items-center gap-3 px-2">
            <Skeleton height={36} radius="full" width={36} />
            <Skeleton height={16} width={112} />
          </div>
        </div>
        <div className="flex flex-1 flex-col px-2 pt-2 pb-6">
          <div className="p-1.5">
            <Skeleton height={14} width={72} />
          </div>
          {[0, 1, 2].map((item) => (
            <div className="flex h-11 items-center gap-3 px-2" key={item}>
              <Skeleton height={20} width={20} />
              <Skeleton height={14} width={item === 1 ? 92 : 72} />
            </div>
          ))}
        </div>
        <div className="p-2">
          <Skeleton height={44} width="100%" />
        </div>
      </nav>

      <div className="min-w-0 flex-1 overflow-y-auto">
        <header className="flex h-14 items-center justify-between border-border border-b bg-surface px-4 md:hidden">
          <WorkingCvWordmark className="h-3 w-auto" />
          <Skeleton height={36} width={36} />
        </header>
        <div className="min-h-full px-4 py-4 sm:px-6 lg:px-7 lg:py-6">
          <div className="mx-auto w-full max-w-4xl rounded-container border border-border bg-background-layer-elevated">
            <div className="flex flex-col gap-4 p-5">
              <div className="flex items-center justify-between">
                <Skeleton height={20} width={112} />
                <Skeleton height={28} width={72} />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Skeleton height={40} width="100%" />
                <Skeleton height={40} width="100%" />
              </div>
              <Skeleton height={40} width="100%" />
              <div className="flex flex-col gap-2 border-border border-t pt-4">
                <Skeleton height={14} width={96} />
                <Skeleton height={14} width="72%" />
                <Skeleton height={14} width="44%" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
