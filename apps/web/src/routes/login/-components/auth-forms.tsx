import { useHydrated } from "@tanstack/react-router";
import { LogoDiscord, LogoGoogle, LogoLinkedin, LogoX } from "@working-cv/icon";
import { Button, Callout, VStack } from "@working-cv/design-system";
import { useEffect, useState } from "react";
import { routes } from "~/constants/routes";
import { signIn } from "~/lib/auth-client";
import { requestBrowser } from "~/lib/browser-api/client";
import { m } from "~/paraglide/messages";
import { parseLoginCallbackUrl } from "./login-callback";

const authenticationProviders = [
  { id: "google", Icon: LogoGoogle, label: m.auth_continue_with_google },
  { id: "discord", Icon: LogoDiscord, label: m.auth_continue_with_discord },
  { id: "linkedin", Icon: LogoLinkedin, label: m.auth_continue_with_linkedin },
  { id: "twitter", Icon: LogoX, label: m.auth_continue_with_x },
] as const;

function getPostAuthCallbackURL(requestedCallbackUrl?: string) {
  return new URL(
    parseLoginCallbackUrl(requestedCallbackUrl) ?? routes.dashboard,
    window.location.origin,
  ).href;
}

export function AuthForms({ callbackUrl }: { callbackUrl?: string }) {
  const [error, setError] = useState<string | null>(null);
  const isInteractive = useHydrated();
  const [pendingAction, setPendingAction] = useState<
    (typeof authenticationProviders)[number]["id"] | "dev" | null
  >(null);
  const actionsDisabled = !isInteractive || pendingAction !== null;

  useEffect(() => {
    function restoreActions() {
      setPendingAction(null);
    }

    window.addEventListener("pageshow", restoreActions);
    return () => window.removeEventListener("pageshow", restoreActions);
  }, []);

  async function handleDevLogin() {
    setPendingAction("dev");
    setError(null);
    try {
      await requestBrowser("/api/dev/login", { method: "POST" });
      window.location.assign(getPostAuthCallbackURL(callbackUrl));
    } catch {
      setError(m.auth_error());
      setPendingAction(null);
    }
  }

  async function handleProvider(id: (typeof authenticationProviders)[number]["id"]) {
    setError(null);
    setPendingAction(id);
    try {
      await signIn.social({
        provider: id,
        callbackURL: getPostAuthCallbackURL(callbackUrl),
        fetchOptions: {
          onError: () => {
            setError(m.auth_error());
            setPendingAction(null);
          },
        },
      });
    } catch {
      setError(m.auth_error());
      setPendingAction(null);
    }
  }

  return (
    <VStack gap="x4">
      {error ? <Callout tone="critical">{error}</Callout> : null}
      {import.meta.env.DEV ? (
        <Button
          className="justify-center"
          disabled={actionsDisabled}
          loading={pendingAction === "dev"}
          onClick={handleDevLogin}
          size="medium"
          variant="outline"
        >
          Dev login
        </Button>
      ) : null}
      {authenticationProviders.map(({ id, Icon, label }) => (
        <Button
          className="min-h-fit py-dimension-1-5 whitespace-normal wrap-anywhere"
          key={id}
          disabled={actionsDisabled}
          loading={pendingAction === id}
          onClick={() => void handleProvider(id)}
          prefix={<Icon />}
          size="medium"
          variant="outline"
        >
          {label()}
        </Button>
      ))}
    </VStack>
  );
}
