"use client";

import { LogoApple, LogoDiscord, LogoGoogle, LogoLinkedin, LogoX } from "@working-cv/icon";
import { Button, Callout, VStack } from "@working-cv/design-system";
import { useEffect, useState } from "react";
import { signIn } from "~/lib/auth-client";
import { requestBrowser } from "~/lib/browser-api/client";
import { m } from "~/paraglide/messages";

const providers = [
  { id: "google", Icon: LogoGoogle, label: m.auth_continue_with_google },
  { id: "discord", Icon: LogoDiscord, label: m.auth_continue_with_discord },
  { id: "apple", Icon: LogoApple, label: m.auth_continue_with_apple },
  { id: "linkedin", Icon: LogoLinkedin, label: m.auth_continue_with_linkedin },
  { id: "twitter", Icon: LogoX, label: m.auth_continue_with_x },
] as const;

function getPostAuthCallbackURL() {
  return new URL("/dashboard", window.location.origin).toString();
}

export function AuthForms() {
  const [error, setError] = useState<string | null>(null);
  const [isDevLoginPending, setIsDevLoginPending] = useState(false);
  const [pendingProvider, setPendingProvider] = useState<(typeof providers)[number]["id"] | null>(
    null,
  );

  useEffect(() => {
    function restoreActions() {
      setIsDevLoginPending(false);
      setPendingProvider(null);
    }

    window.addEventListener("pageshow", restoreActions);
    return () => window.removeEventListener("pageshow", restoreActions);
  }, []);

  async function handleDevLogin() {
    setIsDevLoginPending(true);
    setError(null);
    try {
      await requestBrowser("/api/dev/login", { method: "POST" });
      window.location.assign("/dashboard");
    } catch {
      setError(m.auth_error());
      setIsDevLoginPending(false);
    }
  }

  function handleProvider(id: (typeof providers)[number]["id"]) {
    setError(null);
    setPendingProvider(id);
    signIn.social({
      provider: id,
      callbackURL: getPostAuthCallbackURL(),
      fetchOptions: {
        onError: () => {
          setError(m.auth_error());
          setPendingProvider(null);
        },
      },
    });
  }

  return (
    <VStack gap="x3">
      {error ? <Callout tone="critical">{error}</Callout> : null}
      {import.meta.env.DEV ? (
        <Button
          className="justify-center"
          disabled={pendingProvider !== null}
          loading={isDevLoginPending}
          onClick={handleDevLogin}
          size="medium"
          variant="outline"
        >
          Dev login
        </Button>
      ) : null}
      {providers.map(({ id, Icon, label }) => (
        <Button
          className="justify-center"
          key={id}
          disabled={isDevLoginPending || pendingProvider !== null}
          loading={pendingProvider === id}
          onClick={() => handleProvider(id)}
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
