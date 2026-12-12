import { fromString as parseInstant } from "temporal-polyfill/fns/Instant";
import { Flex, HelpBubble, Skeleton } from "@working-cv/design-system";
import { useId, useState } from "react";
import { m } from "~/paraglide/messages";
import { getLocale } from "~/paraglide/runtime";

export interface BucketViews {
  readonly bucket: string;
  readonly label: string;
  readonly uniques: number;
  readonly views: number;
}

export function bucketDateLabel(bucket: string, locale: string): string {
  const daily = bucket.length === 10;
  return new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "short",
    day: "numeric",
    weekday: "long",
    ...(daily ? { timeZone: "UTC" } : { hour: "numeric", minute: "2-digit" }),
  }).format(parseInstant(daily ? `${bucket}T00:00:00Z` : `${bucket}:00:00Z`).epochMilliseconds);
}

export function ViewsChart({
  series,
  loading,
}: {
  series: readonly BucketViews[];
  loading: boolean;
}) {
  const id = useId();
  const [triggerId, setTriggerId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [focusIndex, setFocusIndex] = useState(series.length - 1);
  const peak = Math.max(1, ...series.map((entry) => entry.views));
  const empty = !loading && series.every((entry) => entry.views === 0);
  const locale = getLocale();

  return (
    <HelpBubble.Root<BucketViews>
      open={open && !loading}
      triggerId={triggerId}
      onOpenChange={(nextOpen, details) => {
        setOpen(nextOpen);
        if (details.trigger) setTriggerId(details.trigger.id);
      }}
    >
      {({ payload }) => (
        <>
          <Flex
            align={empty ? "center" : "end"}
            justify={empty ? "center" : undefined}
            aria-hidden={loading || undefined}
            aria-label={empty || loading ? undefined : m.insights_window_views()}
            role={empty || loading ? undefined : "group"}
            className="mt-dimension-4 h-40 w-full rounded-container border border-border bg-background-layer p-dimension-4"
            data-insights-chart=""
          >
            {empty ? (
              <p className="text-center text-body-small text-foreground-muted">
                {m.insights_empty()}
              </p>
            ) : (
              series.map((entry, index) =>
                loading ? (
                  <Skeleton
                    className="h-full min-w-0 flex-1"
                    data-insights-bar=""
                    key={entry.bucket}
                    radius="8"
                  />
                ) : (
                  <HelpBubble.Trigger
                    aria-label={`${bucketDateLabel(entry.bucket, locale)}: ${m.insights_column_views()} ${entry.views.toLocaleString(locale)}, ${m.insights_column_visitors()} ${entry.uniques.toLocaleString(locale)}`}
                    className={`group flex h-full min-w-0 flex-1 items-end rounded-control-small outline-offset-2 focus-visible:outline-2 focus-visible:outline-focus-ring-color ${series.length <= 30 ? "px-dimension-0-5" : ""} ${series.length > 30 && series.length <= 90 ? "@md:px-px" : ""}`}
                    closeDelay={100}
                    data-insights-bar=""
                    delay={0}
                    id={`${id}-${index}`}
                    key={entry.bucket}
                    onFocus={(event) => {
                      setFocusIndex(index);
                      if (event.currentTarget.matches(":focus-visible")) {
                        setTriggerId(event.currentTarget.id);
                        setOpen(true);
                      }
                    }}
                    onKeyDown={(event) => {
                      let next = null;
                      if (event.key === "ArrowRight") next = Math.min(series.length - 1, index + 1);
                      else if (event.key === "ArrowLeft") next = Math.max(0, index - 1);
                      else if (event.key === "Home") next = 0;
                      else if (event.key === "End") next = series.length - 1;
                      if (next === null) return;
                      event.preventDefault();
                      document.getElementById(`${id}-${next}`)?.focus();
                    }}
                    openOnHover
                    payload={entry}
                    tabIndex={index === Math.min(focusIndex, series.length - 1) ? 0 : -1}
                  >
                    <span
                      className="pointer-events-none block min-h-px w-full rounded-control-small bg-background-brand group-hover:opacity-70 group-data-[popup-open]:opacity-70"
                      data-insights-bar-fill=""
                      style={{ height: `${(entry.views / peak) * 100}%` }}
                    />
                  </HelpBubble.Trigger>
                ),
              )
            )}
          </Flex>
          {!empty && (
            <div
              aria-hidden="true"
              className="relative mx-dimension-4 mt-dimension-1 h-[1lh] border-x border-transparent text-caption text-foreground-muted tabular-nums"
            >
              {series.map(({ bucket, label }, index) =>
                index === 0 ||
                index === Math.floor(series.length / 2) ||
                index === series.length - 1 ? (
                  <div
                    key={bucket}
                    className="absolute w-[5ch] -translate-x-1/2 text-center whitespace-nowrap"
                    style={{
                      left: `clamp(2.5ch, ${((index + 0.5) / series.length) * 100}%, 100% - 2.5ch)`,
                    }}
                  >
                    {loading ? (
                      <Skeleton className="block h-[1lh] w-full" />
                    ) : (
                      <span>{bucket.length === 10 ? label.slice(5) : label}</span>
                    )}
                  </div>
                ) : null,
              )}
            </div>
          )}
          {payload && (
            <HelpBubble.Content
              initialFocus={false}
              finalFocus={false}
              data-insights-chart-detail=""
            >
              <span className="block">{bucketDateLabel(payload.bucket, locale)}</span>
              <span className="mt-dimension-2 flex justify-between gap-dimension-4">
                <span>{m.insights_column_views()}</span>
                <span className="shrink-0 tabular-nums whitespace-nowrap">
                  {payload.views.toLocaleString(locale)}
                </span>
              </span>
              <span className="flex justify-between gap-dimension-4">
                <span>{m.insights_column_visitors()}</span>
                <span className="shrink-0 tabular-nums whitespace-nowrap">
                  {payload.uniques.toLocaleString(locale)}
                </span>
              </span>
            </HelpBubble.Content>
          )}
        </>
      )}
    </HelpBubble.Root>
  );
}
