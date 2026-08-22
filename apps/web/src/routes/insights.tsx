import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { Box, Flex, HelpBubble, IconButton } from "@working-cv/design-system";
import { CircleQuestionMarkIcon } from "@working-cv/icon";
import { lazy, Suspense, useCallback, useState } from "react";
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
  INSIGHTS_RANGE_PRESETS,
  presetRange,
  type InsightsRange,
  type InsightsRangePreset,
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

/** Pulled in on demand so the calendar never weighs down the first insights paint. */
const InsightsRangePicker = lazy(() => import("./-insights-range-picker"));

const DEFAULT_PRESET: InsightsRangePreset = 30;

interface DailyViews {
  day: string;
  uniques: number;
  views: number;
}

type InsightsStats = { readonly days: readonly DailyViews[]; readonly totalViews: number } | null;

async function loadStats(range: InsightsRange): Promise<InsightsStats> {
  const result = await fetchQuery<InsightsRouteQueryType>(
    getCurrentEnvironment(),
    InsightsRouteQueryRequest,
    range,
  ).toPromise();
  return result?.viewer?.viewStats ?? null;
}

export const Route = createFileRoute("/insights")({
  ssr: "data-only",
  loader: async () => {
    const session = await getServerSession();
    if (!session) throw redirect({ to: routes.login });
    if (!session.user.username) throw redirect({ to: routes.onboarding });
    const range = presetRange(DEFAULT_PRESET, new Date());
    const result = await fetchQuery<InsightsRouteQueryType>(
      getCurrentEnvironment(),
      InsightsRouteQueryRequest,
      range,
    ).toPromise();
    return {
      avatarUrl: session.user.image ?? undefined,
      handle: session.user.username,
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
  pendingComponent: () => (
    <DashboardSkeleton
      loadingLabel={m.dashboard_loading()}
      panel={
        <InsightsPanelSkeleton
          heading={m.insights_heading()}
          window={m.insights_window({ days: DEFAULT_PRESET })}
        />
      }
      sectionsLabel={m.dashboard_sections()}
    />
  ),
});

function rangeLabel(preset: InsightsRangePreset): string {
  return preset === 1 ? m.insights_range_today() : m.insights_window({ days: preset });
}

function SummaryCard({ label, value }: { label: string; value: number }) {
  return (
    <Box className="flex-1 rounded-container border border-border bg-background p-4">
      <p className="text-sm text-text-secondary">{label}</p>
      <p className="mt-1 font-semibold text-2xl text-text-primary tabular-nums">
        {value.toLocaleString()}
      </p>
    </Box>
  );
}

function ViewsChart({ series }: { series: readonly DailyViews[] }) {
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
          key={entry.day}
          style={{ height: `${(entry.views / peak) * 100}%` }}
        />
      ))}
    </Flex>
  );
}

function InsightsRoute() {
  const { avatarUrl, handle, publicUrlEnabled, range, stats } = Route.useLoaderData();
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
      editorPanel={<InsightsPanel initialRange={range} initialStats={stats} />}
      handle={handle}
      onAction={(section) => void navigate({ search: { section }, to: routes.dashboard })}
      onSignOut={handleSignOut}
      profileHref={publicUrlEnabled ? `/${handle}` : undefined}
      sectionHref={(section) => `${routes.dashboard}?section=${section}`}
      title={m.insights_heading()}
    />
  );
}

function RangeControls({
  busy,
  onSelect,
  range,
  selectedPreset,
}: {
  readonly busy: boolean;
  readonly onSelect: (range: InsightsRange, preset: InsightsRangePreset | null) => void;
  readonly range: InsightsRange;
  readonly selectedPreset: InsightsRangePreset | null;
}) {
  return (
    <Flex as="fieldset" className="mt-dimension-3 flex-wrap gap-dimension-2 border-0 p-0">
      <legend className="sr-only">{m.insights_range_label()}</legend>
      {INSIGHTS_RANGE_PRESETS.map((preset) => (
        <button
          aria-pressed={selectedPreset === preset}
          className="min-h-9 cursor-pointer rounded-pill border border-border px-dimension-3 text-body-small text-foreground-neutral transition-colors duration-fast aria-pressed:border-transparent aria-pressed:bg-background-neutral-inverted aria-pressed:text-foreground-neutral-inverted disabled:cursor-not-allowed disabled:opacity-60 [@media(hover:hover)]:hover:bg-background-transparent-hover"
          disabled={busy}
          key={preset}
          onClick={() => onSelect(presetRange(preset, new Date()), preset)}
          type="button"
        >
          {rangeLabel(preset)}
        </button>
      ))}
      <Suspense fallback={null}>
        <InsightsRangePicker
          from={range.from}
          maxDate={new Date()}
          onChange={(next) => onSelect(next, null)}
          to={range.to}
        />
      </Suspense>
    </Flex>
  );
}

function InsightsPanel({
  initialRange,
  initialStats,
}: {
  readonly initialRange: InsightsRange;
  readonly initialStats: InsightsStats;
}) {
  const [range, setRange] = useState(initialRange);
  const [selectedPreset, setSelectedPreset] = useState<InsightsRangePreset | null>(DEFAULT_PRESET);
  const [stats, setStats] = useState(initialStats);
  const [busy, setBusy] = useState(false);

  const selectRange = useCallback((next: InsightsRange, preset: InsightsRangePreset | null) => {
    setRange(next);
    setSelectedPreset(preset);
    setBusy(true);
    void loadStats(next)
      .then(setStats)
      .finally(() => setBusy(false));
  }, []);

  const days = stats?.days ?? [];
  const series = buildDailySeries(days, range);
  const windowViews = days.reduce((total, entry) => total + entry.views, 0);
  const windowUniques = days.reduce((total, entry) => total + entry.uniques, 0);
  const windowLabel = selectedPreset
    ? rangeLabel(selectedPreset)
    : m.insights_range_custom_value({ from: range.from, to: range.to });

  return (
    <Box className="overflow-hidden rounded-container border border-border bg-background-layer-elevated">
      <Box className="border-border border-b px-dimension-5 py-dimension-4">
        <Flex align="start" gap="x2" justify="between">
          <Box className="min-w-0">
            <h2 className="font-medium text-label text-text-primary">{m.insights_heading()}</h2>
            <p className="mt-dimension-1 text-body-small text-foreground-neutral-subtle">
              {windowLabel}
            </p>
          </Box>
          <HelpBubble.Root>
            <HelpBubble.Trigger
              closeDelay={100}
              delay={200}
              openOnHover
              render={
                <IconButton
                  aria-label={m.insights_methodology_label()}
                  className="shrink-0 text-foreground-muted"
                  icon={<CircleQuestionMarkIcon />}
                  size="xsmall"
                />
              }
            />
            <HelpBubble.Content align="end">{m.insights_methodology()}</HelpBubble.Content>
          </HelpBubble.Root>
        </Flex>
        <RangeControls
          busy={busy}
          onSelect={selectRange}
          range={range}
          selectedPreset={selectedPreset}
        />
      </Box>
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
                {m.insights_column_day()}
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
            {days.length === 0 ? (
              <tr>
                <td className="py-4 text-text-secondary" colSpan={3}>
                  {m.insights_empty()}
                </td>
              </tr>
            ) : (
              days.map((entry) => (
                <tr className="border-border border-b" key={entry.day}>
                  <th className="py-2 font-normal text-text-primary" scope="row">
                    {entry.day}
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
