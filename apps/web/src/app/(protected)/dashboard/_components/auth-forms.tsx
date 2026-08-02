"use client";

import { LogoApple, LogoDiscord, LogoGoogle, LogoLinkedin, LogoX } from "@working-cv/icon";
import { Button, Callout, VStack } from "@working-cv/design-system";
import { useTranslations } from "~/lib/i18n";
import { useState } from "react";
import { signIn } from "~/lib/auth-client";
import { requestBrowser } from "~/lib/browser-api/client";

const providers = [
  { id: "google", Icon: LogoGoogle, labelKey: "continueWithGoogle" },
  { id: "discord", Icon: LogoDiscord, labelKey: "continueWithDiscord" },
  { id: "apple", Icon: LogoApple, labelKey: "continueWithApple" },
  { id: "linkedin", Icon: LogoLinkedin, labelKey: "continueWithLinkedin" },
  { id: "twitter", Icon: LogoX, labelKey: "continueWithX" },
] as const;

export function AuthForms() {
  const t = useTranslations("auth");
  const [error, setError] = useState<string | null>(null);
  const [isDevLoginPending, setIsDevLoginPending] = useState(false);
  const [pendingProvider, setPendingProvider] = useState<(typeof providers)[number]["id"] | null>(
    null,
  );

  async function handleDevLogin() {
    setIsDevLoginPending(true);
    setError(null);
    try {
      await requestBrowser("/api/dev/login", { method: "POST" });
      window.location.assign("/dashboard");
    } catch {
      setError(t("error"));
      setIsDevLoginPending(false);
    }
  }

  function handleProvider(id: (typeof providers)[number]["id"]) {
    setError(null);
    setPendingProvider(id);
    signIn.social({
      provider: id,
      callbackURL: "/dashboard",
      fetchOptions: {
        onError: () => {
          setError(t("error"));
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
      {providers.map(({ id, Icon, labelKey }) => (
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
          {t(labelKey)}
        </Button>
      ))}
    </VStack>
  );
}
