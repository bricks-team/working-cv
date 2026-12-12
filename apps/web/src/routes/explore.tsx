import { Link, createFileRoute } from "@tanstack/react-router";
import { Avatar, Box, Button, cn, Skeleton } from "@working-cv/design-system";
import { SiteHeader } from "~/components/site-header";
import type { ReactNode } from "react";
import styles from "./-components/explore.module.css";
import ExploreRouteQueryRequest from "~/__generated__/ExploreRouteQuery.graphql";
import type { ExploreRouteQuery as ExploreRouteQueryType } from "~/__generated__/ExploreRouteQuery.graphql";
import { createPageHead } from "~/lib/page-metadata";
import { fetchRouteQuery } from "~/lib/relay/environment";
import { m } from "~/paraglide/messages";

const RECENT_LIMIT = 15;
const graphemes = new Intl.Segmenter();

const gridClassName = "grid grid-cols-1 gap-dimension-3 sm:grid-cols-2 lg:grid-cols-3";
const cardClassName =
  "flex h-full min-h-40 flex-col wrap-anywhere rounded-container border border-border bg-background-layer-elevated p-dimension-5";
const cardNameClassName = "font-semibold text-base text-text-primary";
const cardHandleClassName = "mt-dimension-1 text-sm text-text-tertiary";
const cardHeadlineClassName =
  "mt-dimension-3 line-clamp-2 text-sm text-text-secondary leading-relaxed";

export const Route = createFileRoute("/explore")({
  component: ExploreRoute,
  head: () =>
    createPageHead(m.explore_page_title(), {
      description: m.explore_description(),
      pathname: "/explore",
    }),
  loader: ({ abortController }) =>
    fetchRouteQuery<ExploreRouteQueryType>(
      ExploreRouteQueryRequest,
      {
        limit: RECENT_LIMIT,
      },
      abortController.signal,
    ),
  pendingComponent: () => <ExploreSkeleton />,
});

function ExploreShell({ children }: { children: ReactNode }) {
  return (
    <Box className="min-h-dvh w-full bg-background-layer">
      <SiteHeader homeLabel={m.explore_home()}>
        <Button.Link render={<Link to="/dashboard" />} shape="rounded" variant="outline">
          {m.explore_create_cv()}
        </Button.Link>
      </SiteHeader>

      <Box
        aria-labelledby="explore-heading"
        as="section"
        className="mx-auto flex w-full max-w-4xl flex-col gap-dimension-5 px-global-gutter py-dimension-10 sm:py-dimension-14"
      >
        <h1
          className="text-balance font-semibold text-title text-foreground-neutral"
          id="explore-heading"
        >
          {m.explore_eyebrow()}
        </h1>

        {children}
      </Box>
    </Box>
  );
}

function ExploreRoute() {
  const data = Route.useLoaderData();
  const items = data?.recentCvs ?? [];

  return (
    <ExploreShell>
      <div className={styles.content} data-explore-content="">
        {items.length ? (
          <ul className={cn(gridClassName, "list-none p-0")}>
            {items.map((item) => {
              const name = item.displayName?.trim() || item.username;
              return (
                <li key={item.username}>
                  <Link
                    className={cn(
                      cardClassName,
                      "group transition-colors duration-fast ease-easing-standard hover:border-stroke-strong focus-visible:outline-[length:var(--focus-ring-width)] focus-visible:outline-offset-[var(--focus-ring-width)] focus-visible:outline-focus-ring-color motion-reduce:transition-none",
                    )}
                    params={{ username: item.username }}
                    to="/$username"
                  >
                    <Avatar aria-hidden="true" size="40">
                      {item.avatarUrl ? <Avatar.Image alt="" src={item.avatarUrl} /> : null}
                      <Avatar.Fallback>
                        {graphemes.segment(name).containing(0)?.segment.toUpperCase()}
                      </Avatar.Fallback>
                    </Avatar>
                    <Box className="mt-dimension-4">
                      <h2 className={cardNameClassName}>{name}</h2>
                      <p className={cardHandleClassName}>@{item.username}</p>
                    </Box>
                    {item.headline ? (
                      <p className={cardHeadlineClassName}>{item.headline}</p>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <Box className="rounded-container border border-border bg-background-layer-elevated px-dimension-5 py-dimension-14 text-center sm:px-dimension-6">
            <h2 className="text-balance break-keep wrap-anywhere font-medium text-base text-text-primary">
              {m.explore_empty_title()}
            </h2>
          </Box>
        )}
      </div>
    </ExploreShell>
  );
}

function TextLineSkeleton({ className, width }: { className: string; width: string }) {
  return (
    <Box aria-hidden="true" className={className}>
      <Box className="flex h-[1lh] items-center">
        <Skeleton className={cn("h-[1em] max-w-full", width)} radius="8" />
      </Box>
    </Box>
  );
}

function ExploreSkeleton() {
  return (
    <ExploreShell>
      <output aria-busy="true" aria-label={m.explore_eyebrow()} className="sr-only">
        {m.explore_eyebrow()}
      </output>
      <Box className={gridClassName}>
        {Array.from({ length: RECENT_LIMIT }, (_, index) => index).map((card) => (
          <Box className={cardClassName} data-explore-skeleton-card="" key={card}>
            <Skeleton className="size-dimension-10 shrink-0" radius="full" />
            <Box className="mt-dimension-4">
              <TextLineSkeleton className={cardNameClassName} width="w-32" />
              <TextLineSkeleton className={cardHandleClassName} width="w-24" />
            </Box>
            <TextLineSkeleton className={cardHeadlineClassName} width="w-full" />
          </Box>
        ))}
      </Box>
    </ExploreShell>
  );
}
