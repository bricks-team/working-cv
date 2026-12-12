import { fromString as parseInstant } from "temporal-polyfill/fns/Instant";
import { instant, plainDateISO } from "temporal-polyfill/fns/Now";
import { createLazyFileRoute, getRouteApi, useNavigate } from "@tanstack/react-router";
import { Box, ChipTab, Flex, HelpBubble, IconButton, Skeleton } from "@working-cv/design-system";
import { ChevronDownIcon, CircleQuestionMarkIcon } from "@working-cv/icon";
import { lazy, Suspense, useDeferredValue, useMemo } from "react";
import { useLazyLoadQuery } from "react-relay";
import InsightsRouteQueryRequest from "~/__generated__/InsightsRouteQuery.graphql";
import type { InsightsRouteQuery as InsightsRouteQueryType } from "~/__generated__/InsightsRouteQuery.graphql";
import { routes } from "~/constants/routes";
import { m } from "~/paraglide/messages";
import { getLocale } from "~/paraglide/runtime";
import {
  buildDailySeries,
  buildHourlySeries,
  INSIGHTS_RANGE_PRESETS,
  presetDays,
  presetRange,
  ROLLING_WINDOW_HOURS,
  searchPreset,
  searchRange,
  toDayRange,
  toLocalHourLabel,
  type InsightsRange,
  type InsightsRangePreset,
  type InsightsSearch,
} from "./-insights-range";
import { ViewsChart, type BucketViews } from "./-insights-views-chart";

const InsightsRangePicker = lazy(() => import("./-insights-range-picker"));

type InsightsStats = NonNullable<InsightsRouteQueryType["response"]["viewer"]>["viewStats"];

const insightsRoute = getRouteApi("/_workspace/insights");
const cardGridClassName = "grid grid-cols-1 gap-dimension-3 @2xl:grid-cols-3";

export const Route = createLazyFileRoute("/_workspace/insights")({
  component: InsightsRoute,
});

function rangeLabel(preset: InsightsRangePreset): string {
  const days = presetDays(preset);
  return days === null ? m.insights_range_24h() : m.insights_window({ days });
}

function SummaryCard({
  label,
  value,
  loading,
}: {
  label: string;
  value: number;
  loading?: boolean;
}) {
  return (
    <Box
      className="flex min-w-0 flex-col gap-dimension-1 rounded-container border border-border bg-background-layer p-dimension-4"
      data-insights-summary-card=""
    >
      <p className="flex-1 text-body-small text-foreground-muted">{label}</p>
      <Box
        className="flex min-h-[1lh] items-center font-semibold text-title text-foreground-neutral tabular-nums wrap-anywhere"
        data-insights-value=""
      >
        {loading ? (
          <Skeleton className="block h-[1em] w-[3ch]" />
        ) : (
          value.toLocaleString(getLocale())
        )}
      </Box>
    </Box>
  );
}

function InsightsRoute() {
  const search = insightsRoute.useSearch();
  const { preset, from, to } = search;
  const range = useMemo(() => searchRange({ preset, from, to }, instant()), [preset, from, to]);
  const deferredRange = useDeferredValue(range);
  return (
    <Suspense
      fallback={
        <InsightsPanel range={range} selectedPreset={searchPreset(search)} stats={null} loading />
      }
    >
      <InsightsResolved range={range} queryRange={deferredRange} search={search} />
    </Suspense>
  );
}

function InsightsResolved({
  range,
  queryRange,
  search,
}: {
  range: InsightsRange;
  queryRange: InsightsRange;
  search: InsightsSearch;
}) {
  const result = useLazyLoadQuery<InsightsRouteQueryType>(InsightsRouteQueryRequest, queryRange, {
    fetchPolicy: "network-only",
    networkCacheConfig: { force: true },
  });
  return (
    <InsightsPanel
      range={range}
      selectedPreset={searchPreset(search)}
      stats={result.viewer?.viewStats ?? null}
      busy={range !== queryRange}
    />
  );
}

const CUSTOM_RANGE_VALUE = "custom";

function RangeControls({
  range,
  selectedPreset,
  disabled = false,
}: {
  readonly disabled?: boolean;
  readonly range: InsightsRange;
  readonly selectedPreset: InsightsRangePreset | null;
}) {
  const navigate = useNavigate();
  const selectRange = (search: InsightsSearch) => {
    void navigate({ replace: true, search, to: routes.insights });
  };
  const calendarRange = toDayRange(range) ?? toDayRange(presetRange("30d", instant()));

  return (
    <ChipTab.Root
      className="min-w-0 @max-3xl:w-full"
      onValueChange={(value) => {
        const preset = INSIGHTS_RANGE_PRESETS.find((entry) => entry === value);
        if (preset) selectRange({ preset });
      }}
      value={selectedPreset ?? CUSTOM_RANGE_VALUE}
    >
      <ChipTab.List
        className="@max-3xl:grid @max-3xl:auto-rows-fr @max-xl:grid-cols-2 @xl:@max-3xl:grid-cols-4 @max-xs:[&_[role=tab]]:px-dimension-2 @max-3xl:[&_[role=tab]]:wrap-anywhere @max-3xl:[&_[role=tab]]:text-balance"
        aria-label={m.insights_range_label()}
      >
        {INSIGHTS_RANGE_PRESETS.map((preset) => (
          <ChipTab.Trigger disabled={disabled} key={preset} value={preset}>
            {rangeLabel(preset)}
          </ChipTab.Trigger>
        ))}
        <Suspense
          fallback={
            <ChipTab.Trigger disabled value={CUSTOM_RANGE_VALUE}>
              {m.insights_range_custom()}
            </ChipTab.Trigger>
          }
        >
          <InsightsRangePicker
            disabled={disabled}
            from={calendarRange?.from ?? ""}
            maxDate={plainDateISO("UTC")}
            onChange={selectRange}
            selected={selectedPreset === null}
            to={calendarRange?.to ?? ""}
            value={CUSTOM_RANGE_VALUE}
          />
        </Suspense>
      </ChipTab.List>
    </ChipTab.Root>
  );
}

function DetailsSummary({ label }: { label: string }) {
  return (
    <summary className="-mx-dimension-2 flex min-h-dimension-10 cursor-pointer list-none items-center justify-between gap-dimension-3 rounded-control px-dimension-2 text-body-small font-medium text-foreground-muted wrap-anywhere transition-colors duration-fast motion-reduce:transition-none hover:bg-background-neutral-weak hover:text-foreground-neutral focus-visible:outline-2 focus-visible:outline-focus-ring-color [&::-webkit-details-marker]:hidden select-none">
      {label}
      <ChevronDownIcon
        size={16}
        className="shrink-0 transition-transform duration-fast ease-out group-open/details:rotate-180 motion-reduce:transition-none"
      />
    </summary>
  );
}

function InsightsPanel({
  range,
  selectedPreset,
  stats,
  loading = false,
  busy = false,
}: {
  readonly range: InsightsRange;
  readonly selectedPreset: InsightsRangePreset | null;
  readonly stats: InsightsStats;
  readonly loading?: boolean;
  readonly busy?: boolean;
}) {
  const pending = loading || busy;
  const numberFormat = new Intl.NumberFormat(getLocale());
  const calendarRange = toDayRange(range);
  const series: BucketViews[] = calendarRange
    ? buildDailySeries(stats?.days ?? [], calendarRange).map((entry) => ({
        label: entry.day,
        bucket: entry.day,
        uniques: entry.uniques,
        views: entry.views,
      }))
    : buildHourlySeries(
        stats?.hours ?? [],
        range.hours ?? ROLLING_WINDOW_HOURS,
        stats?.asOf ? parseInstant(stats.asOf) : instant(),
      ).map((entry) => ({
        label: toLocalHourLabel(entry.hour),
        bucket: entry.hour,
        uniques: entry.uniques,
        views: entry.views,
      }));
  const rows = series.filter((entry) => entry.views > 0 || entry.uniques > 0).toReversed();
  const windowViews = series.reduce((total, entry) => total + entry.views, 0);
  const windowUniques = stats?.windowUniques ?? 0;
  const windowLabel = selectedPreset
    ? rangeLabel(selectedPreset)
    : m.insights_range_custom_value({
        from: calendarRange?.from ?? "",
        to: calendarRange?.to ?? "",
      });

  return (
    <Box
      className="@container overflow-hidden rounded-container border border-border bg-background-layer-elevated"
      data-insights-panel=""
    >
      <Flex className="flex-col items-start gap-dimension-3 border-border border-b px-dimension-5 py-dimension-4 @3xl:flex-row @3xl:items-center @3xl:justify-between">
        <Box className="min-w-0">
          <Flex align="center" gap="x1">
            <h2 className="font-semibold text-heading text-foreground-neutral">
              {m.insights_heading()}
            </h2>
            <HelpBubble.Root>
              <HelpBubble.Trigger
                closeDelay={100}
                delay={200}
                openOnHover
                render={
                  <IconButton
                    aria-label={m.insights_methodology_label()}
                    className="text-foreground-muted"
                    icon={<CircleQuestionMarkIcon />}
                    size="xsmall"
                  />
                }
              />
              <HelpBubble.Content>{m.insights_methodology()}</HelpBubble.Content>
            </HelpBubble.Root>
          </Flex>
          <p className="mt-dimension-1 text-body-small text-foreground-muted tabular-nums">
            {windowLabel}
          </p>
        </Box>
        <RangeControls disabled={loading} range={range} selectedPreset={selectedPreset} />
      </Flex>
      <Box
        aria-busy={pending || undefined}
        className="p-dimension-5"
        data-insights-busy={pending || undefined}
      >
        <Box className={cardGridClassName}>
          <SummaryCard
            loading={pending}
            label={m.insights_total_views()}
            value={stats?.totalViews ?? 0}
          />
          <SummaryCard loading={pending} label={m.insights_window_views()} value={windowViews} />
          <SummaryCard
            loading={pending}
            label={m.insights_window_visitors()}
            value={windowUniques}
          />
        </Box>

        <output className="mt-dimension-3 block text-caption text-foreground-muted">
          {m.insights_period_note()}
          {pending ? <span className="sr-only">{m.insights_loading()}</span> : null}
        </output>
        <ViewsChart
          key={`${pending}-${range.from}-${range.to}-${range.hours}`}
          series={series}
          loading={pending}
        />
        <details
          className="group/details mt-dimension-4"
          data-insights-history=""
          inert={pending || undefined}
        >
          <DetailsSummary label={m.insights_table_caption()} />
          <Box className="mt-dimension-3 max-h-56 overflow-auto">
            {pending ? (
              <Skeleton className="block h-32 w-full" radius="8" />
            ) : (
              <>
                {rows.length === 0 ? (
                  <p className="py-dimension-6 text-center text-body-small text-foreground-muted">
                    {m.insights_empty()}
                  </p>
                ) : (
                  <Box
                    as="table"
                    className="w-full text-body-small text-foreground-neutral tabular-nums whitespace-nowrap"
                  >
                    <caption className="sr-only">{m.insights_table_caption()}</caption>
                    <thead>
                      <tr className="border-border border-b text-left text-foreground-muted">
                        <th className="py-dimension-2 font-medium" scope="col">
                          {calendarRange ? m.insights_column_day() : m.insights_column_hour()}
                        </th>
                        <th
                          className="py-dimension-2 pl-dimension-3 text-right font-medium"
                          scope="col"
                        >
                          {m.insights_column_views()}
                        </th>
                        <th
                          className="py-dimension-2 pl-dimension-3 text-right font-medium"
                          scope="col"
                        >
                          {m.insights_column_visitors()}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((entry) => (
                        <tr className="border-border border-b" key={entry.bucket}>
                          <th className="py-dimension-2 text-left font-normal" scope="row">
                            {entry.label}
                          </th>
                          <td className="py-dimension-2 pl-dimension-3 text-right">
                            {numberFormat.format(entry.views)}
                          </td>
                          <td className="py-dimension-2 pl-dimension-3 text-right">
                            {numberFormat.format(entry.uniques)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Box>
                )}
              </>
            )}
          </Box>
        </details>
        <InsightsBreakdowns rows={stats?.breakdown ?? []} loading={pending} />
      </Box>
    </Box>
  );
}

const BREAKDOWN_PREVIEW_ROWS = 4;

function InsightsBreakdowns({
  rows,
  loading,
}: {
  rows: readonly { dimension: string; value: string; views: number }[];
  loading: boolean;
}) {
  const labels: Record<string, string> = {
    direct: m.insights_source_direct(),
    internal: m.insights_source_internal(),
    other: m.insights_other(),
    desktop: m.insights_device_desktop(),
    mobile: m.insights_device_mobile(),
    tablet: m.insights_device_tablet(),
  };
  return (
    <>
      <div className={`mt-dimension-6 ${cardGridClassName}`}>
        {(
          [
            ["source", m.insights_sources()],
            ["device", m.insights_devices()],
            ["browser", m.insights_browsers()],
          ] as const
        ).map(([dimension, title]) => {
          const entries = (loading ? [] : rows)
            .filter((row) => row.dimension === dimension)
            .map((entry) => (
              <li
                className="flex items-baseline justify-between gap-dimension-3 text-body-small"
                key={entry.value}
              >
                <span className="min-w-0 wrap-anywhere">{labels[entry.value] ?? entry.value}</span>
                <span className="shrink-0 text-right tabular-nums whitespace-nowrap">
                  {entry.views.toLocaleString(getLocale())}
                </span>
              </li>
            ));
          const remaining = entries.slice(BREAKDOWN_PREVIEW_ROWS);
          return (
            <section
              className="min-w-0 rounded-container border border-border bg-background-layer p-dimension-4"
              key={dimension}
            >
              <Flex align="center" gap="x1">
                <h3 className="text-body-small font-medium">{title}</h3>
                <HelpBubble.Root>
                  <HelpBubble.Trigger
                    closeDelay={100}
                    delay={200}
                    openOnHover
                    render={
                      <IconButton
                        aria-label={m.insights_breakdown_help_label({ category: title })}
                        className="text-foreground-muted"
                        icon={<CircleQuestionMarkIcon />}
                        size="xsmall"
                      />
                    }
                  />
                  <HelpBubble.Content>{m.insights_breakdown_note()}</HelpBubble.Content>
                </HelpBubble.Root>
              </Flex>
              <div className="mt-dimension-3 min-h-24" data-insights-breakdown="">
                {loading ? (
                  <ul className="space-y-dimension-2" aria-hidden="true">
                    {["first", "second", "third"].map((row) => (
                      <li
                        className="flex h-[1lh] items-center justify-between gap-dimension-3 text-body-small"
                        key={row}
                      >
                        <Skeleton className="h-[1em] w-1/2" />
                        <Skeleton className="h-[1em] w-[2ch]" />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <>
                    {entries.length ? (
                      <ul className="space-y-dimension-2">
                        {entries.slice(0, BREAKDOWN_PREVIEW_ROWS)}
                      </ul>
                    ) : (
                      <p className="text-body-small text-foreground-muted">
                        {m.insights_breakdown_empty()}
                      </p>
                    )}
                    {remaining.length > 0 && (
                      <details className="group/details mt-dimension-2">
                        <DetailsSummary
                          label={m.insights_breakdown_more({
                            category: title,
                            count: remaining.length,
                          })}
                        />
                        <ul className="mt-dimension-2 space-y-dimension-2">{remaining}</ul>
                      </details>
                    )}
                  </>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
