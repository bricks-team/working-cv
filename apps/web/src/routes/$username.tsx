import { createFileRoute } from "@tanstack/react-router";
import { Box } from "@working-cv/design-system";
import { useEffect, useState } from "react";
import { fetchQuery } from "react-relay";
import PublicCvRouteQueryRequest from "~/__generated__/PublicCvRouteQuery.graphql";
import type { PublicCvRouteQuery as PublicCvRouteQueryType } from "~/__generated__/PublicCvRouteQuery.graphql";
import { CvView } from "~/components/cv-view";
import { NotFoundContent } from "~/components/not-found-content";
import { createPageHead } from "~/lib/page-metadata";
import { useCvViewBeacon } from "~/lib/cv-view-beacon";
import { m } from "~/paraglide/messages";
import { parsePublicCvPayload } from "~/lib/public-cv";
import { getCurrentEnvironment } from "~/lib/relay/environment";
import { getSession } from "~/lib/browser-api/client";
import wCvLogoUrl from "../../brand/w-cv.svg?url";

export const Route = createFileRoute("/$username")({
  component: PublicCvRoute,
  loader: async ({ params }) => {
    const result = await fetchQuery<PublicCvRouteQueryType>(
      getCurrentEnvironment(),
      PublicCvRouteQueryRequest,
      { username: params.username },
    ).toPromise();
    const snapshot = result?.cvByUsername?.publicSnapshot;
    const data = snapshot ? parsePublicCvPayload(snapshot.payload) : null;
    return {
      avatarUrl: result?.cvByUsername?.avatarUrl ?? undefined,
      data,
      displayName: data?.profile?.displayName ?? params.username,
      found: Boolean(data),
      headline: data?.profile?.headline ?? null,
      location: data?.profile?.location ?? null,
    };
  },
  head: ({ loaderData, params }) => {
    const title = `${loaderData?.displayName ?? params.username} | working.cv`;
    return createPageHead(title, {
      description: buildProfileDescription(loaderData),
      // A missing profile still renders a 200 shell, so keep it out of the index.
      noindex: loaderData ? !loaderData.found : true,
      pathname: `/${params.username}`,
    });
  },
  pendingComponent: PublicCvPending,
});

function buildProfileDescription(
  loaderData:
    | { displayName?: string; headline?: string | null; location?: string | null }
    | undefined,
) {
  const parts = [loaderData?.headline, loaderData?.location].filter((part): part is string =>
    Boolean(part?.trim()),
  );
  return parts.length > 0 ? parts.join(" · ") : m.metadata_description();
}

function PublicCvPending() {
  return <Box aria-busy="true" className="min-h-dvh" />;
}

function PublicCvRoute() {
  const { username } = Route.useParams();
  const { avatarUrl, data } = Route.useLoaderData();

  useCvViewBeacon(username, Boolean(data));

  if (!data) {
    return (
      <NotFoundContent
        description={m.not_found_description()}
        goHome={m.not_found_go_home()}
        title={m.not_found_title()}
      />
    );
  }

  return (
    <>
      <CvView
        avatarUrl={avatarUrl}
        certifications={data.certifications}
        skillGroups={data.skillGroups}
        educations={data.educations}
        positions={data.positions}
        profile={data.profile}
        projects={data.projects}
        username={username}
      />
      <PublicCvConversionCta />
    </>
  );
}

function PublicCvConversionCta() {
  const [isAnonymous, setIsAnonymous] = useState(false);

  useEffect(() => {
    let active = true;
    void getSession()
      .then((session) => {
        if (active) setIsAnonymous(session === null);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  if (!isAnonymous) return null;

  return (
    <a
      className="z-toast mb-[max(var(--dimension-4),env(safe-area-inset-bottom))] ml-[max(var(--dimension-3),env(safe-area-inset-left))] inline-flex h-dimension-10 max-w-[calc(100vw-var(--dimension-6))] self-start items-center gap-dimension-1 rounded-pill border border-stroke-neutral-muted bg-background-layer-elevated px-dimension-4 font-medium text-sm text-text-primary shadow-elevation-overlay outline-none transition-[background-color,border-color] duration-fast ease-easing-standard focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring-color [@media(hover:hover)]:hover:border-stroke-strong [@media(hover:hover)]:hover:bg-background-neutral-weak-hover motion-reduce:transition-none sm:fixed sm:bottom-[max(var(--dimension-3),env(safe-area-inset-bottom))] sm:left-[max(var(--dimension-3),env(safe-area-inset-left))] sm:mb-0 sm:ml-0"
      data-public-cv-conversion-cta=""
      href="https://www.working.cv"
      rel="noopener noreferrer"
      target="_blank"
    >
      <span>{m.public_cv_create_cta_create()}</span>
      <span>{m.public_cv_create_cta_your()}</span>
      <img
        alt="w.cv"
        className="h-2.5 w-auto [[data-theme=dark]_&]:invert"
        height="229"
        src={wCvLogoUrl}
        width="875"
      />
    </a>
  );
}
