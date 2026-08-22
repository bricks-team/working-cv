import { Link, createFileRoute } from "@tanstack/react-router";
import { Avatar, Box, Button, Field, Flex, TextField } from "@working-cv/design-system";
import { WorkingCvWordmark } from "@working-cv/icon";
import type { FormEvent } from "react";
import { fetchQuery } from "react-relay";
import ExploreRouteQueryRequest from "~/__generated__/ExploreRouteQuery.graphql";
import type { ExploreRouteQuery as ExploreRouteQueryType } from "~/__generated__/ExploreRouteQuery.graphql";
import { createPageHead } from "~/lib/page-metadata";
import { getCurrentEnvironment } from "~/lib/relay/environment";
import { m } from "~/paraglide/messages";

const MAX_FILTER_LENGTH = 80;

interface ExploreSearch {
  cursor?: string;
  location?: string;
  q?: string;
}

function readFilter(value: unknown) {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed.length <= MAX_FILTER_LENGTH ? trimmed : undefined;
}

export const Route = createFileRoute("/explore")({
  component: ExploreRoute,
  head: () =>
    createPageHead(m.explore_page_title(), {
      description: m.explore_description(),
      pathname: "/explore",
    }),
  loaderDeps: ({ search }) => ({
    cursor: search.cursor,
    location: search.location,
    q: search.q,
  }),
  loader: async ({ deps }) =>
    fetchQuery<ExploreRouteQueryType>(getCurrentEnvironment(), ExploreRouteQueryRequest, {
      cursor: deps.cursor ?? null,
      limit: 24,
      location: deps.location ?? null,
      search: deps.q ?? null,
    }).toPromise(),
  pendingComponent: () => <Box aria-busy="true" className="min-h-dvh" />,
  validateSearch: (search: Record<string, unknown>): ExploreSearch => ({
    cursor:
      typeof search.cursor === "string" && search.cursor.length <= 30 ? search.cursor : undefined,
    location: readFilter(search.location),
    q: readFilter(search.q),
  }),
});

function ExploreRoute() {
  const data = Route.useLoaderData();
  const navigate = Route.useNavigate();
  const { location: locationFilter, q } = Route.useSearch();
  const page = data?.discoverableCvs;
  const hasFilters = Boolean(q || locationFilter);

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
          <Button.Link render={<Link to="/dashboard" />} shape="rounded" variant="outline">
            {m.explore_create_cv()}
          </Button.Link>
        </Flex>
      </Box>

      <Box
        aria-labelledby="explore-heading"
        as="section"
        className="mx-auto w-full max-w-4xl px-global-gutter py-6 lg:py-8"
      >
        <h1 className="font-semibold text-lg text-text-primary leading-snug" id="explore-heading">
          {m.explore_eyebrow()}
        </h1>

        <Box aria-label={m.explore_filters_label()} as="search" className="mt-5 block">
          <Box
            as="form"
            onSubmit={(event: FormEvent<HTMLFormElement>) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              void navigate({
                search: {
                  cursor: undefined,
                  location: readFilter(form.get("location")),
                  q: readFilter(form.get("q")),
                },
              });
            }}
          >
            <Flex className="flex-col gap-3 sm:flex-row sm:items-end" gap="x3">
              <Field.Root className="flex-1" controlId="explore-search">
                <Field.Label>{m.explore_search_label()}</Field.Label>
                <TextField
                  defaultValue={q ?? ""}
                  key={q ?? ""}
                  maxLength={MAX_FILTER_LENGTH}
                  name="q"
                  placeholder={m.explore_search_placeholder()}
                  stretch
                  type="search"
                />
              </Field.Root>
              <Field.Root className="flex-1" controlId="explore-location">
                <Field.Label>{m.explore_location_label()}</Field.Label>
                <TextField
                  defaultValue={locationFilter ?? ""}
                  key={locationFilter ?? ""}
                  maxLength={MAX_FILTER_LENGTH}
                  name="location"
                  placeholder={m.explore_location_placeholder()}
                  stretch
                  type="search"
                />
              </Field.Root>
              <Flex gap="x2">
                <Button shape="rounded" type="submit">
                  {m.explore_search_submit()}
                </Button>
                {hasFilters ? (
                  <Button.Link
                    render={<Link search={{}} to="/explore" />}
                    shape="rounded"
                    variant="ghost"
                  >
                    {m.explore_filters_clear()}
                  </Button.Link>
                ) : null}
              </Flex>
            </Flex>
          </Box>
        </Box>

        {page?.items.length ? (
          <ul className="mt-5 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
            {page.items.map((item) => {
              const name = item.displayName?.trim() || item.username;
              return (
                <li key={item.username}>
                  <Link
                    className="group flex h-full min-h-40 flex-col rounded-container border border-border bg-background-layer-elevated p-5 transition-colors hover:border-stroke-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                    params={{ username: item.username }}
                    to="/$username"
                  >
                    <Avatar size="40">
                      {item.avatarUrl ? <Avatar.Image alt={name} src={item.avatarUrl} /> : null}
                      <Avatar.Fallback>{name.charAt(0).toUpperCase()}</Avatar.Fallback>
                    </Avatar>
                    <Box className="mt-4">
                      <h2 className="font-semibold text-base text-text-primary">{name}</h2>
                      <p className="mt-1 text-sm text-text-tertiary">@{item.username}</p>
                    </Box>
                    {item.headline ? (
                      <p className="mt-3 line-clamp-2 text-sm text-text-secondary leading-relaxed">
                        {item.headline}
                      </p>
                    ) : null}
                    {item.location ? (
                      <p className="mt-auto pt-4 text-caption text-text-tertiary">
                        {item.location}
                      </p>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <Box className="mt-5 rounded-container border border-border bg-background-layer-elevated px-5 py-14 text-center sm:px-6">
            <h2 className="font-medium text-base text-text-primary">
              {hasFilters ? m.explore_no_results_title() : m.explore_empty_title()}
            </h2>
            <p className="mt-2 text-sm text-text-secondary">
              {hasFilters ? m.explore_no_results_description() : m.explore_empty_description()}
            </p>
          </Box>
        )}

        {page?.nextCursor ? (
          <Flex className="mt-6" justify="center">
            <Button.Link
              render={
                <Link
                  search={{ cursor: page.nextCursor, location: locationFilter, q }}
                  to="/explore"
                />
              }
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
