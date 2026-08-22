import { Link, createFileRoute, redirect } from "@tanstack/react-router";
import { Box, Button, Flex } from "@working-cv/design-system";
import { WorkingCvWordmark } from "@working-cv/icon";
import { fetchQuery } from "react-relay";
import InsightsRouteQueryRequest from "~/__generated__/InsightsRouteQuery.graphql";
import type { InsightsRouteQuery as InsightsRouteQueryType } from "~/__generated__/InsightsRouteQuery.graphql";
import { routes } from "~/constants/routes";
import { createPageHead } from "~/lib/page-metadata";
import { getCurrentEnvironment } from "~/lib/relay/environment";
import { getServerSession } from "~/lib/session.functions";
import { m } from "~/paraglide/messages";

const WINDOW_DAYS = 30;

interface DailyViews {
  day: string;
  uniques: number;
  views: number;
}

export const Route = createFileRoute("/insights")({
  ssr: "data-only",
  loader: async () => {
    const session = await getServerSession();
    if (!session) throw redirect({ to: routes.login });
    const result = await fetchQuery<InsightsRouteQueryType>(
      getCurrentEnvironment(),
      InsightsRouteQueryRequest,
      { days: WINDOW_DAYS },
    ).toPromise();
    return { stats: result?.viewer?.viewStats ?? null };
  },
  component: InsightsRoute,
  head: () =>
    createPageHead(m.insights_page_title(), {
      description: m.insights_description(),
      noindex: true,
      pathname: routes.insights,
    }),
  pendingComponent: () => <Box aria-busy="true" className="min-h-dvh" />,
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
  const { stats } = Route.useLoaderData();
  const days = stats?.days ?? [];
  const series = buildDailySeries(days, WINDOW_DAYS, new Date());
  const windowViews = days.reduce((total, entry) => total + entry.views, 0);
  const windowUniques = days.reduce((total, entry) => total + entry.uniques, 0);

  return (
    <Box className="min-h-dvh w-full bg-background-layer">
      <Box as="header" className="h-14 border-border border-b">
        <Flex
          align="center"
          className="mx-auto h-full w-full max-w-4xl px-global-gutter"
          justify="between"
        >
          <Link aria-label={m.explore_home()} to="/">
            <WorkingCvWordmark className="h-3 w-auto" />
          </Link>
          <Button.Link render={<Link to={routes.dashboard} />} shape="rounded" variant="outline">
            {m.insights_back_to_dashboard()}
          </Button.Link>
        </Flex>
      </Box>

      <Box
        aria-labelledby="insights-heading"
        as="section"
        className="mx-auto w-full max-w-4xl px-global-gutter py-6 lg:py-8"
      >
        <h1 className="font-semibold text-lg text-text-primary leading-snug" id="insights-heading">
          {m.insights_heading()}
        </h1>
        <p className="mt-2 text-sm text-text-secondary">
          {m.insights_window({ days: WINDOW_DAYS })}
        </p>

        <Flex className="mt-5 flex-col gap-3 sm:flex-row" gap="x3">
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
