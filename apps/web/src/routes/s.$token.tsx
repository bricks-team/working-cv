import { createFileRoute } from "@tanstack/react-router";
import { fetchQuery } from "react-relay";
import ShareLinkCvRouteQueryRequest from "~/__generated__/ShareLinkCvRouteQuery.graphql";
import type { ShareLinkCvRouteQuery as ShareLinkCvRouteQueryType } from "~/__generated__/ShareLinkCvRouteQuery.graphql";
import { CvView } from "~/components/cv-view";
import { CvViewSkeleton } from "~/components/cv-view-skeleton";
import { NotFoundContent } from "~/components/not-found-content";
import { useCvViewBeacon } from "~/lib/cv-view-beacon";
import { createPageHead } from "~/lib/page-metadata";
import { parsePublicCvPayload } from "~/lib/public-cv";
import { getCurrentEnvironment } from "~/lib/relay/environment";
import { m } from "~/paraglide/messages";

const SHARE_TOKEN_PATTERN = /^[A-Za-z0-9_-]{22}$/;

/** Rejects malformed tokens before they reach the API so guessing costs nothing to serve. */
export function isShareTokenParam(token: string): boolean {
  return SHARE_TOKEN_PATTERN.test(token);
}

export const Route = createFileRoute("/s/$token")({
  loader: async ({ params }) => {
    if (!isShareTokenParam(params.token)) {
      return { avatarUrl: undefined, data: null, username: "" };
    }
    const result = await fetchQuery<ShareLinkCvRouteQueryType>(
      getCurrentEnvironment(),
      ShareLinkCvRouteQueryRequest,
      { token: params.token },
    ).toPromise();
    const snapshot = result?.cvByShareToken?.publicSnapshot;
    return {
      avatarUrl: result?.cvByShareToken?.avatarUrl ?? undefined,
      data: snapshot ? parsePublicCvPayload(snapshot.payload) : null,
      username: result?.cvByShareToken?.username ?? "",
    };
  },
  component: ShareLinkCvRoute,
  // A share link is meant for the people who received it, never for search results.
  head: () =>
    createPageHead(m.share_link_page_title(), {
      description: m.share_link_description(),
      noindex: true,
      pathname: "/s",
    }),
  pendingComponent: CvViewSkeleton,
});

function ShareLinkCvRoute() {
  const { avatarUrl, data, username } = Route.useLoaderData();

  // Share links are the only way to reach an unlisted CV, so its views count here.
  useCvViewBeacon(username, Boolean(data));

  if (!data) {
    return (
      <NotFoundContent
        description={m.share_link_not_found_description()}
        goHome={m.not_found_go_home()}
        title={m.share_link_not_found_title()}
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
