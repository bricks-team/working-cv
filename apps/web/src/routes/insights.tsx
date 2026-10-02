import { createFileRoute, redirect, useNavigate, useRouterState } from "@tanstack/react-router";
import { Box, ChipTab, Flex, HelpBubble, IconButton, Skeleton } from "@working-cv/design-system";
import { ChevronDownIcon, CircleQuestionMarkIcon } from "@working-cv/icon";
import { lazy, Suspense, useCallback, useDeferredValue, useEffect, useMemo, useState } from "react";
import { useLazyLoadQuery } from "react-relay";
import { signOut } from "~/lib/auth-client";
import { requestBrowser, type ServerSession } from "~/lib/browser-api/client";
import InsightsRouteQueryRequest from "~/__generated__/InsightsRouteQuery.graphql";
import type { InsightsRouteQuery as InsightsRouteQueryType } from "~/__generated__/InsightsRouteQuery.graphql";
import { routes } from "~/constants/routes";
import { createPageHead } from "~/lib/page-metadata";
import { getServerSession } from "~/lib/session.functions";
import { m } from "~/paraglide/messages";
import {
  buildDailySeries,
  buildHourlySeries,
  INSIGHTS_RANGE_PRESETS,
  parseInsightsSearch,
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
import {
  getDashboardShellActions,
  getDashboardShellLabels,
} from "./dashboard/-components/dashboard-shell-config";
import { DashboardShell } from "./dashboard/-components/dashboard-shell";
import { DashboardSkeleton } from "./dashboard/-components/dashboard-skeleton";

const InsightsRangePicker = lazy(() => import("./-insights-range-picker"));

interface BucketViews {
  label: string;
  uniques: number;
  views: number;
}

type InsightsStats = NonNullable<InsightsRouteQueryType["response"]["viewer"]>["viewStats"];

async function getInsightsSession(): Promise<ServerSession | null> {
  if (typeof window === "undefined") return getServerSession();
  const response = await requestBrowser("/api/auth/get-session", {
    signal: AbortSignal.timeout(12_000),
  });
  return (await response.json()) as ServerSession | null;
}

export const Route = createFileRoute("/insights")({
  ssr: "data-only",
  validateSearch: (search: Record<string, unknown>): InsightsSearch => parseInsightsSearch(search),
  shouldReload: ({ cause }) => cause !== "stay",
  loader: async () => {
    const session = await getInsightsSession();
    if (!session) throw redirect({ to: routes.login });
    if (!session.user.username) throw redirect({ to: routes.onboarding });
    return {
      avatarUrl: session.user.image ?? undefined,
      handle: session.user.username,
    };
  },
  component: InsightsRoute,
  head: () =>
    createPageHead(m.insights_page_title(), {
      description: m.insights_description(),
      noindex: true,
      pathname: routes.insights,
    }),
  pendingComponent: () => <InsightsPending />,
});

function InsightsPending() {
  const search = parseInsightsSearch(useRouterState({ select: (state) => state.location.search }));
  return (
    <DashboardSkeleton
      loadingLabel={m.dashboard_loading()}
      panel={
        <InsightsPanel
          range={searchRange(search, new Date())}
          selectedPreset={searchPreset(search)}
          stats={null}
          loading
        />
      }
      sectionsLabel={m.dashboard_sections()}
    />
  );
}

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
      className="flex-1 rounded-container border border-border bg-background p-4"
      data-insights-summary-card=""
    >
      <p className="text-sm text-text-secondary">{label}</p>
      <Box
        className="mt-1 flex h-[1lh] items-center font-semibold text-2xl text-text-primary tabular-nums"
        data-insights-value=""
      >
        {loading ? <Skeleton className="block h-[1em] w-[3ch]" /> : value.toLocaleString()}
      </Box>
    </Box>
  );
}

function ViewsChart({ series, loading }: { series: readonly BucketViews[]; loading: boolean }) {
  const peak = Math.max(1, ...series.map((entry) => entry.views));
  const empty = !loading && series.every((entry) => entry.views === 0);
  return (
    <Flex
      align={empty ? "center" : "end"}
      justify={empty ? "center" : undefined}
      aria-hidden={empty ? undefined : true}
      className="mt-4 h-40 w-full gap-1 rounded-container border border-border bg-background p-4"
      data-insights-chart=""
    >
      {empty ? (
        <p className="text-center text-body-small text-text-secondary">{m.insights_empty()}</p>
      ) : (
        series.map((entry) =>
          loading ? (
            <Skeleton className="h-full min-w-0 flex-1" key={entry.label} radius="8" />
          ) : (
            <Box
              className="min-h-px flex-1 rounded-control-small bg-background-brand"
              key={entry.label}
              style={{ height: `${(entry.views / peak) * 100}%` }}
            />
          ),
        )
      )}
    </Flex>
  );
}

function InsightsRoute() {
  const { avatarUrl, handle } = Route.useLoaderData();
  const search = Route.useSearch();
  const { preset, from, to } = search;
  const range = useMemo(() => searchRange({ preset, from, to }, new Date()), [preset, from, to]);
  const deferredRange = useDeferredValue(range);
  const [publicUrlEnabled, setPublicUrlEnabled] = useState(false);
  const navigate = useNavigate();
  const handleSignOut = useCallback(async () => {
    await signOut({
      fetchOptions: {
        onSuccess: () => {
          window.location.href = "/";
        },
      },
    });
  }, []);

  return (
    <DashboardShell
      {...getDashboardShellLabels()}
      actions={getDashboardShellActions()}
      activeSection="insights"
      avatarUrl={avatarUrl}
      editorPanel={
        <Suspense
          fallback={
            <InsightsPanel
              range={range}
              selectedPreset={searchPreset(search)}
              stats={null}
              loading
            />
          }
        >
          <InsightsResolved
            range={range}
            queryRange={deferredRange}
            search={search}
            onPublicUrlEnabled={setPublicUrlEnabled}
          />
        </Suspense>
      }
      handle={handle}
      onAction={(section) => void navigate({ search: { section }, to: routes.dashboard })}
      onMcp={() => void navigate({ to: routes.mcp })}
      onSignOut={handleSignOut}
      profileHref={publicUrlEnabled ? `/${handle}` : undefined}
      sectionHref={(section) => `${routes.dashboard}?section=${section}`}
      title={m.insights_heading()}
    />
  );
}

function InsightsResolved({
  range,
  queryRange,
  search,
  onPublicUrlEnabled,
}: {
  range: InsightsRange;
  queryRange: InsightsRange;
  search: InsightsSearch;
  onPublicUrlEnabled: (enabled: boolean) => void;
}) {
  const result = useLazyLoadQuery<InsightsRouteQueryType>(InsightsRouteQueryRequest, queryRange, {
    fetchPolicy: "network-only",
    networkCacheConfig: { force: true },
  });
  const publicUrlEnabled = result.viewer?.publicSnapshot?.publicUrlEnabled ?? false;
  useEffect(() => onPublicUrlEnabled(publicUrlEnabled), [onPublicUrlEnabled, publicUrlEnabled]);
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
  onSelect,
  range,
  selectedPreset,
  disabled = false,
}: {
  readonly disabled?: boolean;
  readonly onSelect: (search: InsightsSearch) => void;
  readonly range: InsightsRange;
  readonly selectedPreset: InsightsRangePreset | null;
}) {
  const calendarRange = toDayRange(range) ?? toDayRange(presetRange("30d", new Date()));
  const customLabel =
    selectedPreset === null && calendarRange
      ? m.insights_range_custom_value(calendarRange)
      : m.insights_range_custom();

  return (
    <ChipTab.Root
      onValueChange={(value) => {
        const preset = INSIGHTS_RANGE_PRESETS.find((entry) => entry === value);
        if (preset) onSelect({ preset });
      }}
      value={selectedPreset ?? CUSTOM_RANGE_VALUE}
    >
      <ChipTab.List aria-label={m.insights_range_label()}>
        {INSIGHTS_RANGE_PRESETS.map((preset) => (
          <ChipTab.Trigger disabled={disabled} key={preset} value={preset}>
            {rangeLabel(preset)}
          </ChipTab.Trigger>
        ))}
        <Suspense
          fallback={
            <ChipTab.Trigger disabled value={CUSTOM_RANGE_VALUE}>
              {customLabel}
            </ChipTab.Trigger>
          }
        >
          <InsightsRangePicker
            disabled={disabled}
            from={calendarRange?.from ?? ""}
            maxDate={new Date()}
            onChange={onSelect}
            selected={selectedPreset === null}
            to={calendarRange?.to ?? ""}
            value={CUSTOM_RANGE_VALUE}
          />
        </Suspense>
      </ChipTab.List>
    </ChipTab.Root>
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
  const navigate = useNavigate();

  const selectRange = useCallback(
    (search: InsightsSearch) => {
      void navigate({ replace: true, search, to: routes.insights });
    },
    [navigate],
  );

  const pending = loading || busy;
  const calendarRange = toDayRange(range);
  const series: BucketViews[] = calendarRange
    ? buildDailySeries(stats?.days ?? [], calendarRange).map((entry) => ({
        label: entry.day,
        uniques: entry.uniques,
        views: entry.views,
      }))
    : buildHourlySeries(
        stats?.hours ?? [],
        range.hours ?? ROLLING_WINDOW_HOURS,
        new Date(stats?.asOf ?? Date.now()),
      ).map((entry) => ({
        label: toLocalHourLabel(entry.hour),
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
      className="overflow-hidden rounded-container border border-border bg-background-layer-elevated"
      data-insights-panel=""
    >
      <Flex
        align="start"
        className="flex-col gap-dimension-3 border-border border-b px-dimension-5 py-dimension-4 md:flex-row md:items-center md:justify-between"
      >
        <Box className="min-w-0">
          <Flex align="center" gap="x1">
            <h2 className="font-medium text-label text-text-primary">{m.insights_heading()}</h2>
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
          <p className="mt-dimension-1 text-body-small text-foreground-neutral-subtle">
            {windowLabel}
          </p>
        </Box>
        <RangeControls
          disabled={loading}
          onSelect={selectRange}
          range={range}
          selectedPreset={selectedPreset}
        />
      </Flex>
      <Box
        aria-busy={pending || undefined}
        className="p-dimension-5"
        data-insights-busy={pending || undefined}
      >
        <Flex className="flex-col gap-3 sm:flex-row" gap="x3">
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
        </Flex>

        <output className="mt-3 block min-h-5 text-caption text-text-secondary">
          {m.insights_period_note()}
          {pending ? <span className="sr-only">{m.insights_loading()}</span> : null}
        </output>
        <ViewsChart series={series} loading={pending} />
        <details
          className="group/history mt-4"
          data-insights-history=""
          inert={pending || undefined}
        >
          <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-3 rounded-control px-2 text-body-small font-medium text-text-secondary transition-colors duration-150 hover:bg-background hover:text-text-primary focus-visible:outline-2 focus-visible:outline-focus [&::-webkit-details-marker]:hidden">
            {m.insights_table_caption()}
            <ChevronDownIcon
              size={16}
              className="shrink-0 transition-transform duration-150 ease-out group-open/history:rotate-180 motion-reduce:transition-none"
            />
          </summary>
          <Box className="mt-3 max-h-56 overflow-auto">
            {pending ? (
              <Skeleton className="block h-32 w-full" radius="8" />
            ) : rows.length === 0 ? (
              <p className="mt-dimension-6 text-center text-body-small text-text-secondary">
                {m.insights_empty()}
              </p>
            ) : (
              <>
                <Box as="table" className="w-full text-sm">
                  <caption className="sr-only">{m.insights_table_caption()}</caption>
                  <thead>
                    <tr className="border-border border-b text-left text-text-secondary">
                      <th className="py-2 font-medium" scope="col">
                        {calendarRange ? m.insights_column_day() : m.insights_column_hour()}
                      </th>
                      <th className="py-2 text-right font-medium" scope="col">
                        {m.insights_column_views()}
                      </th>
                      <th className="py-2 text-right font-medium" scope="col">
                        {m.insights_column_visitors()}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((entry) => (
                      <tr className="border-border border-b" key={entry.label}>
                        <th className="py-2 font-normal text-text-primary" scope="row">
                          {entry.label}
                        </th>
                        <td className="py-2 text-right tabular-nums text-text-primary">
                          {entry.views}
                        </td>
                        <td className="py-2 text-right tabular-nums text-text-primary">
                          {entry.uniques}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Box>
              </>
            )}
          </Box>
        </details>
        <InsightsBreakdowns rows={stats?.breakdown ?? []} loading={pending} />
      </Box>
    </Box>
  );
}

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
      <div className="mt-6 grid grid-cols-1 gap-3 lg:grid-cols-3">
        {(
          [
            ["source", m.insights_sources()],
            ["device", m.insights_devices()],
            ["browser", m.insights_browsers()],
          ] as const
        ).map(([dimension, title]) => {
          const entries = rows.filter((row) => row.dimension === dimension);
          return (
            <section className="min-w-0 rounded-container border border-border p-4" key={dimension}>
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
              <div className="mt-3 h-24 overflow-auto" data-insights-breakdown="">
                {loading ? (
                  <ul className="space-y-2" aria-hidden="true">
                    {["first", "second", "third"].map((row) => (
                      <li
                        className="flex h-[1lh] items-center justify-between gap-3 text-body-small"
                        key={row}
                      >
                        <Skeleton className="h-[1em] w-1/2" />
                        <Skeleton className="h-[1em] w-[2ch]" />
                      </li>
                    ))}
                  </ul>
                ) : entries.length ? (
                  <ul className="space-y-2">
                    {entries.map((entry) => (
                      <li className="flex justify-between gap-3 text-body-small" key={entry.value}>
                        <span className="min-w-0 break-all">
                          {labels[entry.value] ?? entry.value}
                        </span>
                        <span className="tabular-nums">{entry.views.toLocaleString()}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-body-small text-text-secondary">
                    {m.insights_breakdown_empty()}
                  </p>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
