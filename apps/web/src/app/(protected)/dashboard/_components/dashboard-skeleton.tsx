import { WorkingCvWordmark } from "@working-cv/icon";
import { Skeleton } from "@working-cv/design-system";
import type { DashboardSection } from "./dashboard-sections";

interface DashboardSkeletonProps {
  activeSection?: DashboardSection;
  loadingLabel: string;
  published?: boolean;
  sectionsLabel: string;
}

export function DashboardSkeleton({
  activeSection = "profile",
  loadingLabel,
  published = false,
  sectionsLabel,
}: DashboardSkeletonProps) {
  return (
    <div
      className="flex h-dvh w-screen overflow-hidden bg-background-layer text-foreground-neutral"
      data-dashboard-skeleton-section={activeSection}
    >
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
        <div className="flex flex-col gap-1 p-2">
          {published ? <Skeleton height={44} width="100%" /> : null}
          <Skeleton height={44} width="100%" />
        </div>
      </nav>

      <div className="min-w-0 flex-1 overflow-y-auto">
        <header className="flex h-14 items-center justify-between border-border border-b bg-surface px-4 md:hidden">
          <WorkingCvWordmark className="h-3 w-auto" />
          <Skeleton height={36} width={36} />
        </header>
        <div className="min-h-full px-4 py-4 sm:px-6 lg:px-7 lg:py-6">
          <div className="mx-auto w-full max-w-4xl">
            <div
              className="overflow-hidden rounded-container border border-border bg-background-layer-elevated"
              data-dashboard-skeleton-panel=""
            >
              {activeSection === "settings" ? <SettingsSkeleton /> : null}
              {activeSection === "profile" ? <ProfileSkeleton /> : null}
              {activeSection === "positions" || activeSection === "projects" ? (
                <ListSkeleton />
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ProfileSkeleton() {
  return (
    <>
      <div className="flex flex-col gap-5 p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <FieldSkeleton />
          <FieldSkeleton />
        </div>
        <FieldSkeleton height={94} />
        <div className="grid gap-4 sm:grid-cols-2">
          <FieldSkeleton />
          <FieldSkeleton />
        </div>
        <div className="flex flex-col gap-2 border-border border-t pt-5">
          <Skeleton height={14} width={64} />
          <Skeleton height={40} width="100%" />
        </div>
        <div className="flex flex-col gap-3 border-border border-t pt-5">
          <div className="flex items-center justify-between">
            <Skeleton height={16} width={48} />
            <Skeleton height={32} width={88} />
          </div>
          <Skeleton height={56} width="100%" />
        </div>
      </div>
      <div className="flex justify-end border-border border-t bg-surface-subtle px-5 py-4">
        <Skeleton height={40} width={112} />
      </div>
    </>
  );
}

function SettingsSkeleton() {
  return (
    <div className="flex flex-col gap-5 p-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-col gap-2">
          <Skeleton height={14} width={96} />
          <Skeleton height={12} width={256} />
        </div>
        <Skeleton height={24} radius="full" width={38} />
      </div>
      <div className="flex flex-col gap-2">
        <Skeleton height={14} width={72} />
        <div className="flex gap-2">
          <Skeleton height={40} width="100%" />
          <Skeleton height={40} width={112} />
        </div>
        <Skeleton height={12} width={224} />
      </div>
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="flex flex-col gap-3 p-5">
      <div className="flex justify-end">
        <Skeleton height={32} width={112} />
      </div>
      <div className="flex flex-col overflow-hidden rounded-container border border-border bg-background-neutral-weak">
        {[0, 1, 2].map((item) => (
          <div
            className="flex h-16 items-center gap-3 border-border border-b px-4 py-3 last:border-b-0"
            key={item}
          >
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <Skeleton height={14} width={item === 1 ? 160 : 128} />
              <Skeleton height={12} width={item === 2 ? 96 : 112} />
            </div>
            <Skeleton height={32} width={64} />
          </div>
        ))}
      </div>
    </div>
  );
}

function FieldSkeleton({ height = 40 }: { height?: number }) {
  return (
    <div className="flex flex-col gap-2">
      <Skeleton height={14} width={72} />
      <Skeleton height={height} width="100%" />
    </div>
  );
}
