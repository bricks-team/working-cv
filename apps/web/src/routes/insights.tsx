import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { Box, Flex } from "@working-cv/design-system";
import { useCallback } from "react";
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
  getDashboardShellActions,
  getDashboardShellLabels,
} from "./dashboard/-components/dashboard-shell-config";
import { DashboardShell } from "./dashboard/-components/dashboard-shell";
import {
  DashboardSkeleton,
  InsightsPanelSkeleton,
} from "./dashboard/-components/dashboard-skeleton";

const WINDOW_DAYS = 30;

interface DailyViews {
  day: string;
  uniques: number;
  views: number;
}

type InsightsStats = { readonly days: readonly DailyViews[]; readonly totalViews: number } | null;

export const Route = createFileRoute("/insights")({
  ssr: "data-only",
  loader: async () => {
    const session = await getServerSession();
    if (!session) throw redirect({ to: routes.login });
    if (!session.user.username) throw redirect({ to: routes.onboarding });
    const result = await fetchQuery<InsightsRouteQueryType>(
      getCurrentEnvironment(),
      InsightsRouteQueryRequest,
      { days: WINDOW_DAYS },
    ).toPromise();
    return {
      avatarUrl: session.user.image ?? undefined,
      handle: session.user.username,
      publicUrlEnabled: result?.viewer?.publicSnapshot?.publicUrlEnabled ?? false,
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
          window={m.insights_window({ days: WINDOW_DAYS })}
        />
      }
      sectionsLabel={m.dashboard_sections()}
    />
  ),
});

/** Fills gaps so a quiet day still reads as zero rather than disappearing. */
export function buildDailySeries(
  days: readonly DailyViews[],
  windowDays: number,
  today: Date,
): DailyViews[] {
  const byDay = new Map(days.map((entry) => [entry.day, entry]));
  return Array.from({ length: windowDays }, (_, offset) => {
    const date = new Date(today);
    date.setUTCDate(date.getUTCDate() - (windowDays - 1 - offset));
    const day = date.toISOString().slice(0, 10);
    return byDay.get(day) ?? { day, uniques: 0, views: 0 };
  });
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
  const { avatarUrl, handle, publicUrlEnabled, stats } = Route.useLoaderData();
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
      editorPanel={<InsightsPanel stats={stats} />}
      handle={handle}
      onAction={(section) => void navigate({ search: { section }, to: routes.dashboard })}
      onSignOut={handleSignOut}
      profileHref={publicUrlEnabled ? `/${handle}` : undefined}
      sectionHref={(section) => `${routes.dashboard}?section=${section}`}
      title={m.insights_heading()}
    />
  );
}

function InsightsPanel({ stats }: { stats: InsightsStats }) {
  const days = stats?.days ?? [];
  const series = buildDailySeries(days, WINDOW_DAYS, new Date());
  const windowViews = days.reduce((total, entry) => total + entry.views, 0);
  const windowUniques = days.reduce((total, entry) => total + entry.uniques, 0);

  return (
    <Box className="overflow-hidden rounded-container border border-border bg-background-layer-elevated">
      <Box className="border-border border-b px-dimension-5 py-dimension-4">
        <h2 className="font-medium text-label text-text-primary">{m.insights_heading()}</h2>
        <p className="mt-dimension-1 text-body-small text-foreground-neutral-subtle">
          {m.insights_window({ days: WINDOW_DAYS })}
        </p>
      </Box>
      <Box className="p-dimension-5">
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

        <p className="mt-6 text-text-secondary text-xs">{m.insights_methodology()}</p>
      </Box>
    </Box>
  );
}
