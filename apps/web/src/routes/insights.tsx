import { createFileRoute, redirect, useNavigate, useRouterState } from "@tanstack/react-router";
import { Box, ChipTab, Flex, HelpBubble, IconButton } from "@working-cv/design-system";
import { CircleQuestionMarkIcon } from "@working-cv/icon";
import { lazy, Suspense, useCallback } from "react";
import { fetchQuery } from "react-relay";
import { signOut } from "~/lib/auth-client";
import InsightsRouteQueryRequest from "~/__generated__/InsightsRouteQuery.graphql";
import type { InsightsRouteQuery as InsightsRouteQueryType } from "~/__generated__/InsightsRouteQuery.graphql";
import { routes } from "~/constants/routes";
import { createPageHead } from "~/lib/page-metadata";
import { getCurrentEnvironment } from "~/lib/relay/environment";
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
import {
  DashboardSkeleton,
  InsightsPanelSkeleton,
} from "./dashboard/-components/dashboard-skeleton";
import { readDashboardSkeletonShape } from "./dashboard/-components/dashboard-skeleton-shape";

/** Pulled in on demand so the calendar never weighs down the first insights paint. */
const InsightsRangePicker = lazy(() => import("./-insights-range-picker"));

interface BucketViews {
  label: string;
  uniques: number;
  views: number;
}

type InsightsStats = {
  readonly days: readonly { day: string; uniques: number; views: number }[];
  readonly hours: readonly { hour: string; uniques: number; views: number }[];
  readonly totalViews: number;
  readonly windowUniques: number;
} | null;

export const Route = createFileRoute("/insights")({
  ssr: "data-only",
  validateSearch: (search: Record<string, unknown>): InsightsSearch => parseInsightsSearch(search),
  loaderDeps: ({ search }) => search,
  loader: async ({ deps }) => {
    const session = await getServerSession();
    if (!session) throw redirect({ to: routes.login });
    if (!session.user.username) throw redirect({ to: routes.onboarding });
    const range = searchRange(deps, new Date());
    const result = await fetchQuery<InsightsRouteQueryType>(
      getCurrentEnvironment(),
      InsightsRouteQueryRequest,
      range,
    ).toPromise();
    return {
      avatarUrl: session.user.image ?? undefined,
      handle: session.user.username,
      preset: searchPreset(deps),
      publicUrlEnabled: result?.viewer?.publicSnapshot?.publicUrlEnabled ?? false,
      range,
      stats: result?.viewer?.viewStats ?? null,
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
  const shape = readDashboardSkeletonShape();
  const search = Route.useSearch();
  const preset = searchPreset(search);
  return (
    <DashboardSkeleton
      handle={shape?.username}
      loadingLabel={m.dashboard_loading()}
      panel={
        <InsightsPanelSkeleton
          columns={[
            m.insights_column_day(),
            m.insights_column_views(),
            m.insights_column_visitors(),
          ]}
          emptyLabel={m.insights_empty()}
          heading={m.insights_heading()}
          ranges={[...INSIGHTS_RANGE_PRESETS.map(rangeLabel), m.insights_range_custom()]}
          window={
            preset
              ? rangeLabel(preset)
              : m.insights_range_custom_value({ from: search.from ?? "", to: search.to ?? "" })
          }
        />
      }
      published={(shape?.visibility ?? "private") !== "private"}
      sectionsLabel={m.dashboard_sections()}
    />
  );
}

function rangeLabel(preset: InsightsRangePreset): string {
  const days = presetDays(preset);
  return days === null ? m.insights_range_24h() : m.insights_window({ days });
}

function SummaryCard({ label, value }: { label: string; value: number }) {
  return (
    <Box
      className="flex-1 rounded-container border border-border bg-background p-4"
      data-insights-summary-card=""
    >
      <p className="text-sm text-text-secondary">{label}</p>
      <p className="mt-1 font-semibold text-2xl text-text-primary tabular-nums">
        {value.toLocaleString()}
      </p>
    </Box>
  );
}

function ViewsChart({ series }: { series: readonly BucketViews[] }) {
  const peak = Math.max(1, ...series.map((entry) => entry.views));

  return (
    <Flex
      align="end"
      aria-hidden="true"
      className="mt-4 h-40 w-full gap-1 rounded-container border border-border bg-background p-4"
    >
      {series.map((entry) => (
        <Box
          className="min-h-px flex-1 rounded-control-small bg-accent"
          key={entry.label}
          style={{ height: `${(entry.views / peak) * 100}%` }}
        />
      ))}
    </Flex>
  );
}

function InsightsRoute() {
  const { avatarUrl, handle, preset, publicUrlEnabled, range, stats } = Route.useLoaderData();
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
      editorPanel={<InsightsPanel range={range} selectedPreset={preset} stats={stats} />}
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

const CUSTOM_RANGE_VALUE = "custom";

function RangeControls({
  onSelect,
  range,
  selectedPreset,
}: {
  readonly onSelect: (search: InsightsSearch) => void;
  readonly range: InsightsRange;
  readonly selectedPreset: InsightsRangePreset | null;
}) {
  // The calendar always opens on a real day range, even while a rolling window is active.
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
          <ChipTab.Trigger key={preset} value={preset}>
            {rangeLabel(preset)}
          </ChipTab.Trigger>
        ))}
        {/* The fallback carries the same label so the chip row never resizes. */}
        <Suspense
          fallback={
            <ChipTab.Trigger disabled value={CUSTOM_RANGE_VALUE}>
              {customLabel}
            </ChipTab.Trigger>
          }
        >
          <InsightsRangePicker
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
}: {
  readonly range: InsightsRange;
  readonly selectedPreset: InsightsRangePreset | null;
  readonly stats: InsightsStats;
}) {
  const navigate = useNavigate();
  // The address owns the window, so the loader refetches and the choice
  // survives a reload or the back button.
  const busy = useRouterState({ select: (state) => state.isLoading });
  const selectRange = useCallback(
    (search: InsightsSearch) => {
      void navigate({ replace: true, search, to: routes.insights });
    },
    [navigate],
  );

  const calendarRange = toDayRange(range);
  const series: BucketViews[] = calendarRange
    ? buildDailySeries(stats?.days ?? [], calendarRange).map((entry) => ({
        label: entry.day,
        uniques: entry.uniques,
        views: entry.views,
      }))
    : buildHourlySeries(stats?.hours ?? [], range.hours ?? ROLLING_WINDOW_HOURS, new Date()).map(
        (entry) => ({
          label: toLocalHourLabel(entry.hour),
          uniques: entry.uniques,
          views: entry.views,
        }),
      );
  // Empty buckets pad the chart, so the table only lists the ones that saw traffic.
  const rows = series.filter((entry) => entry.views > 0 || entry.uniques > 0).toReversed();
  const windowViews = series.reduce((total, entry) => total + entry.views, 0);
  // Buckets cannot be summed for visitors, so the server counts the window itself.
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
        <RangeControls onSelect={selectRange} range={range} selectedPreset={selectedPreset} />
      </Flex>
      <Box aria-busy={busy || undefined} className="p-dimension-5">
        <Flex className="flex-col gap-3 sm:flex-row" gap="x3">
          <SummaryCard label={m.insights_total_views()} value={stats?.totalViews ?? 0} />
          <SummaryCard label={m.insights_window_views()} value={windowViews} />
          <SummaryCard label={m.insights_window_visitors()} value={windowUniques} />
        </Flex>

        <ViewsChart series={series} />

        <Box as="table" className="mt-6 w-full text-sm">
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
            {rows.length === 0 ? (
              <tr>
                <td className="py-4 text-text-secondary" colSpan={3}>
                  {m.insights_empty()}
                </td>
              </tr>
            ) : (
              rows.map((entry) => (
                <tr className="border-border border-b" key={entry.label}>
                  <th className="py-2 font-normal text-text-primary" scope="row">
                    {entry.label}
                  </th>
                  <td className="py-2 text-right tabular-nums text-text-primary">{entry.views}</td>
                  <td className="py-2 text-right tabular-nums text-text-primary">
                    {entry.uniques}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </Box>
      </Box>
    </Box>
  );
}
