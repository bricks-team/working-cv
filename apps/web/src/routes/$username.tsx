import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Box } from "@working-cv/design-system";
import { useCallback, useEffect, useState } from "react";
import { ErrorContent } from "~/components/error-content";
import { CvView } from "~/components/cv-view";
import { NotFoundContent } from "~/components/not-found-content";
import { m } from "~/paraglide/messages";
import { requestGraphQL } from "~/lib/browser-api/client";
import {
  CV_BY_USERNAME_QUERY,
  parsePublicCvPayload,
  type CvByUsernameResult,
  type PublicCvData,
} from "~/lib/public-cv";

export const Route = createFileRoute("/$username")({
  component: PublicCvRoute,
});

function PublicCvRoute() {
  const { username } = Route.useParams();
  const navigate = useNavigate();
  const [state, setState] = useState<{ data?: PublicCvData; error?: Error; loading: boolean }>({
    loading: true,
  });

  const load = useCallback(async () => {
    setState({ loading: true });
    try {
      const result = await requestGraphQL<CvByUsernameResult>(CV_BY_USERNAME_QUERY, { username });
      const cv = result.data?.cvByUsername;
      if (cv?.redirected && cv.canonicalUsername) {
        await navigate({
          params: { username: cv.canonicalUsername },
          replace: true,
          to: "/$username",
        });
        return;
      }
      if (!cv?.publicSnapshot) {
        setState({ loading: false });
        return;
      }
      setState({ data: parsePublicCvPayload(cv.publicSnapshot.payload), loading: false });
    } catch (error) {
      setState({
        error: error instanceof Error ? error : new Error("Unknown error"),
        loading: false,
      });
    }
  }, [navigate, username]);

  useEffect(() => {
    void load();
  }, [load]);

  if (state.loading) {
    return <Box aria-busy="true" className="min-h-dvh" />;
  }
  if (state.error) {
    return (
      <ErrorContent
        description={m.error_description()}
        goHome={m.error_go_home()}
        retry={() => void load()}
        title={m.error_title()}
        tryAgain={m.error_try_again()}
      />
    );
  }
  if (!state.data) {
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
      positions={state.data.positions}
      profile={state.data.profile}
      projects={state.data.projects}
      username={username}
    />
  );
}
