import { Link, createFileRoute } from "@tanstack/react-router";
import { Avatar, Box, Button, Flex, VStack } from "@working-cv/design-system";
import { WorkingCvWordmark } from "@working-cv/icon";
import { fetchQuery } from "react-relay";
import ExploreRouteQueryRequest from "~/__generated__/ExploreRouteQuery.graphql";
import type { ExploreRouteQuery as ExploreRouteQueryType } from "~/__generated__/ExploreRouteQuery.graphql";
import { createPageHead } from "~/lib/page-metadata";
import { getCurrentEnvironment } from "~/lib/relay/environment";
import { m } from "~/paraglide/messages";

interface ExploreSearch {
  cursor?: string;
}

export const Route = createFileRoute("/explore")({
  component: ExploreRoute,
  head: () =>
    createPageHead(m.explore_page_title(), {
      description: m.explore_description(),
      pathname: "/explore",
    }),
  loaderDeps: ({ search }) => ({ cursor: search.cursor }),
  loader: async ({ deps }) =>
    fetchQuery<ExploreRouteQueryType>(getCurrentEnvironment(), ExploreRouteQueryRequest, {
      cursor: deps.cursor ?? null,
      limit: 24,
    }).toPromise(),
  pendingComponent: () => <Box aria-busy="true" className="min-h-dvh" />,
  validateSearch: (search: Record<string, unknown>): ExploreSearch => ({
    cursor:
      typeof search.cursor === "string" && search.cursor.length <= 30 ? search.cursor : undefined,
  }),
});

function ExploreRoute() {
  const data = Route.useLoaderData();
  const page = data?.discoverableCvs;

  return (
    <Box className="min-h-dvh w-full bg-background-layer px-global-gutter py-8 sm:py-12">
      <Box className="mx-auto w-full max-w-5xl">
        <Flex align="center" justify="between">
          <Link aria-label={m.explore_home()} to="/">
            <WorkingCvWordmark className="h-5 w-auto" />
          </Link>
          <Button.Link render={<Link to="/dashboard" />} shape="rounded" variant="outline">
            {m.explore_create_cv()}
          </Button.Link>
        </Flex>

        <VStack className="mt-16 sm:mt-24" gap="x3">
          <p className="font-medium text-sm text-text-tertiary">{m.explore_eyebrow()}</p>
          <h1 className="max-w-2xl text-balance break-keep font-semibold text-3xl text-text-primary leading-tight sm:text-4xl">
            {m.explore_title()}
          </h1>
          <p className="max-w-2xl break-keep text-md text-text-secondary leading-relaxed">
            {m.explore_description()}
          </p>
        </VStack>

        {page?.items.length ? (
          <ul className="mt-12 grid list-none grid-cols-1 gap-4 p-0 sm:grid-cols-2 lg:grid-cols-3">
            {page.items.map((item) => {
              const name = item.displayName?.trim() || item.username;
              return (
                <li key={item.username}>
                  <Link
                    className="group flex h-full min-h-48 flex-col rounded-container border border-border bg-background-layer-elevated p-6 transition-colors hover:border-stroke-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                    params={{ username: item.username }}
                    to="/$username"
                  >
                    <Avatar size="56">
                      {item.avatarUrl ? <Avatar.Image alt={name} src={item.avatarUrl} /> : null}
                      <Avatar.Fallback>{name.charAt(0).toUpperCase()}</Avatar.Fallback>
                    </Avatar>
                    <Box className="mt-6">
                      <h2 className="font-semibold text-lg text-text-primary">{name}</h2>
                      <p className="mt-1 text-sm text-text-tertiary">@{item.username}</p>
                    </Box>
                    {item.headline ? (
                      <p className="mt-4 line-clamp-2 text-sm text-text-secondary leading-relaxed">
                        {item.headline}
                      </p>
                    ) : null}
                    {item.location ? (
                      <p className="mt-auto pt-5 text-caption text-text-tertiary">
                        {item.location}
                      </p>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <Box className="mt-12 rounded-container border border-border bg-background-layer-elevated px-6 py-16 text-center">
            <h2 className="font-medium text-lg text-text-primary">{m.explore_empty_title()}</h2>
            <p className="mt-2 text-sm text-text-secondary">{m.explore_empty_description()}</p>
          </Box>
        )}

        {page?.nextCursor ? (
          <Flex className="mt-8" justify="center">
            <Button.Link
              render={<Link search={{ cursor: page.nextCursor }} to="/explore" />}
              shape="rounded"
              variant="outline"
            >
              {m.explore_next()}
            </Button.Link>
          </Flex>
        ) : null}
      </Box>
    </Box>
  );
}
