import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { ErrorContent } from "~/components/error-content";
import { CvView } from "~/components/cv-view";
import { NotFoundContent } from "~/components/not-found-content";
import { useTranslations } from "~/lib/i18n";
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
  const t = useTranslations("error");
  const notFound = useTranslations("notFound");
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
    return <div aria-busy="true" className="min-h-dvh" />;
  }
  if (state.error) {
    return (
      <ErrorContent
        description={t("description")}
        goHome={t("goHome")}
        retry={() => void load()}
        title={t("title")}
        tryAgain={t("tryAgain")}
      />
    );
  }
  if (!state.data) {
    return (
      <NotFoundContent
        description={notFound("description")}
        goHome={notFound("goHome")}
        title={notFound("title")}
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
