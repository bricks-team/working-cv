import { createFileRoute } from "@tanstack/react-router";
import { fetchQuery } from "react-relay";
import PublicCvRouteQueryRequest from "~/__generated__/PublicCvRouteQuery.graphql";
import type { PublicCvRouteQuery as PublicCvRouteQueryType } from "~/__generated__/PublicCvRouteQuery.graphql";
import { CvView } from "~/components/cv-view";
import { CvViewSkeleton } from "~/components/cv-view-skeleton";
import { NotFoundContent } from "~/components/not-found-content";
import { createCvPageHead } from "~/lib/page-metadata";
import { useCvViewBeacon } from "~/lib/cv-view-beacon";
import { m } from "~/paraglide/messages";
import { parsePublicCvPayload } from "~/lib/public-cv";
import { getCurrentEnvironment } from "~/lib/relay/environment";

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
  head: ({ loaderData, params }) =>
    createCvPageHead({
      displayName: loaderData?.displayName ?? params.username,
      headline: loaderData?.headline,
      location: loaderData?.location,
      noindex: loaderData ? !loaderData.found : true,
      pathname: `/${params.username}`,
    }),
  pendingComponent: CvViewSkeleton,
});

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
    <CvView
      avatarUrl={avatarUrl}
      certifications={data.certifications}
      papers={data.papers}
      awards={data.awards}
      educations={data.educations}
      positions={data.positions}
      profile={data.profile}
      projects={data.projects}
      sectionLayout={data.sectionLayout}
      appearance={data.appearance}
      username={username}
    />
  );
}
