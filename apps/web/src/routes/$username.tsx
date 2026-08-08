import { createFileRoute } from "@tanstack/react-router";
import { Box } from "@working-cv/design-system";
import { Suspense } from "react";
import { useLazyLoadQuery } from "react-relay";
import PublicCvRouteQueryRequest from "~/__generated__/PublicCvRouteQuery.graphql";
import type { PublicCvRouteQuery as PublicCvRouteQueryType } from "~/__generated__/PublicCvRouteQuery.graphql";
import { CvView } from "~/components/cv-view";
import { NotFoundContent } from "~/components/not-found-content";
import { m } from "~/paraglide/messages";
import { parsePublicCvPayload } from "~/lib/public-cv";

export const Route = createFileRoute("/$username")({
  component: PublicCvRoute,
});

function PublicCvRoute() {
  return (
    <Suspense fallback={<Box aria-busy="true" className="min-h-dvh" />}>
      <PublicCvContent />
    </Suspense>
  );
}

function PublicCvContent() {
  const { username } = Route.useParams();
  const result = useLazyLoadQuery<PublicCvRouteQueryType>(
    PublicCvRouteQueryRequest,
    { username },
    { fetchPolicy: "store-or-network" },
  );
  const snapshot = result.cvByUsername?.publicSnapshot;

  if (!snapshot) {
    return (
      <NotFoundContent
        description={m.not_found_description()}
        goHome={m.not_found_go_home()}
        title={m.not_found_title()}
      />
    );
  }

  const data = parsePublicCvPayload(snapshot.payload);
  return (
    <CvView
      avatarUrl={result.cvByUsername?.avatarUrl ?? undefined}
      certifications={data.certifications}
      educations={data.educations}
      positions={data.positions}
      profile={data.profile}
      projects={data.projects}
      username={username}
    />
  );
}
