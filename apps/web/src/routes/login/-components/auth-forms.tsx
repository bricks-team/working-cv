import { LogoDiscord, LogoGoogle, LogoLinkedin, LogoX } from "@working-cv/icon";
import { Button, Callout, Checkbox, Text, VStack } from "@working-cv/design-system";
import { useEffect, useState } from "react";
import { signIn } from "~/lib/auth-client";
import { requestBrowser } from "~/lib/browser-api/client";
import { m } from "~/paraglide/messages";
import { getLocale } from "~/paraglide/runtime";
import { ParaglideMessage } from "~/components/paraglide-message";
import { routes } from "~/constants/routes";
import { parseLoginCallbackUrl } from "./login-callback";

const authenticationProviders = [
  { id: "google", Icon: LogoGoogle, label: m.auth_continue_with_google },
  { id: "discord", Icon: LogoDiscord, label: m.auth_continue_with_discord },
  { id: "linkedin", Icon: LogoLinkedin, label: m.auth_continue_with_linkedin },
  { id: "twitter", Icon: LogoX, label: m.auth_continue_with_x },
] as const;

export function getPostAuthCallbackURL(requestedCallbackUrl?: string) {
  const dashboardUrl = new URL("/dashboard", window.location.origin).toString();
  return parseLoginCallbackUrl(requestedCallbackUrl) ?? dashboardUrl;
}

export function AuthForms({ callbackUrl }: { callbackUrl?: string }) {
  const [error, setError] = useState<string | null>(null);
  const [hasAcceptedTerms, setHasAcceptedTerms] = useState(false);
  const [isInteractive, setIsInteractive] = useState(false);
  const [isDevLoginPending, setIsDevLoginPending] = useState(false);
  const [pendingProvider, setPendingProvider] = useState<
    (typeof authenticationProviders)[number]["id"] | null
  >(null);

  useEffect(() => {
    setIsInteractive(true);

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
      window.location.assign(getPostAuthCallbackURL(callbackUrl));
    } catch {
      setError(m.auth_error());
      setIsDevLoginPending(false);
    }
  }

  async function handleProvider(id: (typeof authenticationProviders)[number]["id"]) {
    setError(null);
    setPendingProvider(id);
    try {
      await requestBrowser("/api/legal-acceptance", {
        body: JSON.stringify({
          age14Confirmed: true,
          locale: getLocale(),
          privacyAcknowledged: true,
          termsAccepted: true,
        }),
        headers: { "content-type": "application/json" },
        method: "POST",
      });
      await signIn.social({
        provider: id,
        callbackURL: getPostAuthCallbackURL(callbackUrl),
        fetchOptions: {
          onError: () => {
            setError(m.auth_error());
            setPendingProvider(null);
          },
        },
      });
    } catch {
      setError(m.auth_error());
      setPendingProvider(null);
    }
  }

  return (
    <VStack gap="x4">
      {error ? <Callout tone="critical">{error}</Callout> : null}
      <Checkbox
        className="mb-2 items-start"
        checked={hasAcceptedTerms}
        disabled={!isInteractive}
        label={
          <Text as="span" lineHeight="relaxed" size="body-small">
            <ParaglideMessage
              markup={{
                privacy_link: ({ children }) => (
                  <a
                    className="underline underline-offset-2"
                    href={routes.legals.privacy}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    {children}
                  </a>
                ),
                terms_link: ({ children }) => (
                  <a
                    className="underline underline-offset-2"
                    href={routes.legals.terms}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    {children}
                  </a>
                ),
              }}
              message={m.auth_agreement}
            />
          </Text>
        }
        onCheckedChange={setHasAcceptedTerms}
        required
      />
      {import.meta.env.DEV ? (
        <Button
          className="justify-center"
          disabled={!hasAcceptedTerms || !isInteractive || pendingProvider !== null}
          loading={isDevLoginPending}
          onClick={handleDevLogin}
          size="medium"
          variant="outline"
        >
          Dev login
        </Button>
      ) : null}
      {authenticationProviders.map(({ id, Icon, label }) => (
        <Button
          className="justify-center"
          key={id}
          disabled={!hasAcceptedTerms || isDevLoginPending || pendingProvider !== null}
          loading={pendingProvider === id}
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
