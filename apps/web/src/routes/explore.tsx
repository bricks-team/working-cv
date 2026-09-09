import { Link, createFileRoute } from "@tanstack/react-router";
import { Avatar, Box, Button, cn, Flex, Skeleton } from "@working-cv/design-system";
import { WorkingCvWordmark } from "@working-cv/icon";
import { fetchQuery } from "react-relay";
import ExploreRouteQueryRequest from "~/__generated__/ExploreRouteQuery.graphql";
import type { ExploreRouteQuery as ExploreRouteQueryType } from "~/__generated__/ExploreRouteQuery.graphql";
import { createPageHead } from "~/lib/page-metadata";
import { getCurrentEnvironment } from "~/lib/relay/environment";
import { m } from "~/paraglide/messages";

const RECENT_LIMIT = 15;

const cardClassName =
  "flex h-full min-h-40 flex-col rounded-container border border-border bg-background-layer-elevated p-5";
const cardNameClassName = "font-semibold text-base text-text-primary";
const cardHandleClassName = "mt-1 text-sm text-text-tertiary";
const cardHeadlineClassName = "mt-3 line-clamp-2 text-sm text-text-secondary leading-relaxed";
const cardLocationClassName = "mt-auto pt-4 text-caption text-text-tertiary";

export const Route = createFileRoute("/explore")({
  component: ExploreRoute,
  head: () =>
    createPageHead(m.explore_page_title(), {
      description: m.explore_description(),
      pathname: "/explore",
    }),
  loader: async () =>
    fetchQuery<ExploreRouteQueryType>(getCurrentEnvironment(), ExploreRouteQueryRequest, {
      limit: RECENT_LIMIT,
    }).toPromise(),
  pendingComponent: () => <ExploreSkeleton />,
});

function ExploreRoute() {
  const data = Route.useLoaderData();
  const items = data?.recentCvs ?? [];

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

        {items.length ? (
          <ul className="mt-5 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => {
              const name = item.displayName?.trim() || item.username;
              return (
                <li key={item.username}>
                  <Link
                    className={cn(
                      cardClassName,
                      "group transition-colors hover:border-stroke-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
                    )}
                    params={{ username: item.username }}
                    to="/$username"
                  >
                    <Avatar aria-hidden="true" size="40">
                      {item.avatarUrl ? <Avatar.Image alt="" src={item.avatarUrl} /> : null}
                      <Avatar.Fallback>{name.charAt(0).toUpperCase()}</Avatar.Fallback>
                    </Avatar>
                    <Box className="mt-4">
                      <h2 className={cardNameClassName}>{name}</h2>
                      <p className={cardHandleClassName}>@{item.username}</p>
                    </Box>
                    {item.headline ? (
                      <p className={cardHeadlineClassName}>{item.headline}</p>
                    ) : null}
                    {item.location ? (
                      <p className={cardLocationClassName}>{item.location}</p>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <Box className="mt-5 rounded-container border border-border bg-background-layer-elevated px-5 py-14 text-center sm:px-6">
            <h2 className="font-medium text-base text-text-primary">{m.explore_empty_title()}</h2>
          </Box>
        )}
      </Box>
    </Box>
  );
}

function TextLineSkeleton({ className, width }: { className: string; width: string }) {
  return (
    <span className={cn("relative block", className)}>
      <span aria-hidden="true" className="invisible">
        &nbsp;
      </span>
      <Skeleton className={cn("absolute inset-y-0 left-0", width)} radius="8" />
    </span>
  );
}

function ExploreSkeleton() {
  return (
    <Box className="min-h-dvh w-full bg-background-layer">
      <output aria-busy="true" aria-label={m.explore_eyebrow()} className="sr-only">
        {m.explore_eyebrow()}
      </output>
      <Box as="header" className="h-14 border-border border-b">
        <Flex
          align="center"
          className="mx-auto h-full w-full max-w-4xl px-global-gutter"
          justify="between"
        >
          <WorkingCvWordmark className="h-3 w-auto" />
          <span className="relative inline-flex">
            <Button aria-hidden="true" className="invisible" shape="rounded" tabIndex={-1}>
              {m.explore_create_cv()}
            </Button>
            <Skeleton className="absolute inset-0" radius="full" />
          </span>
        </Flex>
      </Box>
      <Box className="mx-auto w-full max-w-4xl px-global-gutter py-6 lg:py-8">
        <p className="relative font-semibold text-lg text-text-primary leading-snug">
          <span aria-hidden="true" className="invisible">
            {m.explore_eyebrow()}
          </span>
          <Skeleton className="absolute inset-0" radius="8" />
        </p>
        <Box className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: RECENT_LIMIT }, (_, index) => index).map((card) => (
            <Box className={cardClassName} key={card}>
              <Skeleton className="size-10 shrink-0" radius="full" />
              <Box className="mt-4">
                <TextLineSkeleton className={cardNameClassName} width="w-32" />
                <TextLineSkeleton className={cardHandleClassName} width="w-24" />
              </Box>
              <TextLineSkeleton className={cardHeadlineClassName} width="w-full" />
              <TextLineSkeleton className={cardLocationClassName} width="w-20" />
            </Box>
          ))}
        </Box>
      </Box>
    </Box>
  );
}
