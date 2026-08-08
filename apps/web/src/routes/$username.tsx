import { createFileRoute } from "@tanstack/react-router";
import { Box } from "@working-cv/design-system";
import { fetchQuery } from "react-relay";
import PublicCvRouteQueryRequest from "~/__generated__/PublicCvRouteQuery.graphql";
import type { PublicCvRouteQuery as PublicCvRouteQueryType } from "~/__generated__/PublicCvRouteQuery.graphql";
import { CvView } from "~/components/cv-view";
import { NotFoundContent } from "~/components/not-found-content";
import { createPageHead } from "~/lib/page-metadata";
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
    };
  },
  head: ({ loaderData, params }) => {
    const title = `${loaderData?.displayName ?? params.username} | working.cv`;
    return createPageHead(title, {
      description: m.metadata_description(),
      pathname: `/${params.username}`,
    });
  },
  pendingComponent: PublicCvPending,
});

function PublicCvPending() {
  return <Box aria-busy="true" className="min-h-dvh" />;
}

function PublicCvRoute() {
  const { username } = Route.useParams();
  const { avatarUrl, data } = Route.useLoaderData();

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
      educations={data.educations}
      positions={data.positions}
      profile={data.profile}
      projects={data.projects}
      username={username}
    />
  );
}
