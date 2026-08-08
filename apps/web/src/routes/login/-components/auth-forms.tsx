import { LogoDiscord, LogoGoogle, LogoLinkedin, LogoX } from "@working-cv/icon";
import { Box, Button, Callout, Checkbox, VStack } from "@working-cv/design-system";
import { useEffect, useState } from "react";
import { ParaglideMessage } from "~/components/paraglide-message";
import { routes } from "~/constants/routes";
import { signIn } from "~/lib/auth-client";
import { requestBrowser } from "~/lib/browser-api/client";
import { m } from "~/paraglide/messages";

const authenticationProviders = [
  { id: "google", Icon: LogoGoogle, label: m.auth_continue_with_google },
  { id: "discord", Icon: LogoDiscord, label: m.auth_continue_with_discord },
  { id: "linkedin", Icon: LogoLinkedin, label: m.auth_continue_with_linkedin },
  { id: "twitter", Icon: LogoX, label: m.auth_continue_with_x },
] as const;

function getPostAuthCallbackURL() {
  return new URL("/dashboard", window.location.origin).toString();
}

export function AuthForms() {
  const [agreementAccepted, setAgreementAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);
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
      window.location.assign("/dashboard");
    } catch {
      setError(m.auth_error());
      setIsDevLoginPending(false);
    }
  }

  function handleProvider(id: (typeof authenticationProviders)[number]["id"]) {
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
    <VStack gap="x4">
      {error ? <Callout tone="critical">{error}</Callout> : null}
      {import.meta.env.DEV ? (
        <Button
          className="justify-center"
          disabled={!isInteractive || pendingProvider !== null}
          loading={isDevLoginPending}
          onClick={handleDevLogin}
          size="medium"
          variant="outline"
        >
          Dev login
        </Button>
      ) : null}
      <Box className="rounded-container border border-border bg-surface-subtle p-dimension-3">
        <Checkbox
          checked={agreementAccepted}
          className="w-full items-start text-left text-text-secondary text-xs leading-relaxed"
          label={
            <span className="min-w-0 flex-1 pt-px">
              <ParaglideMessage
                markup={{
                  privacy_link: ({ children }) => (
                    <a
                      className="whitespace-nowrap underline underline-offset-2 transition-colors duration-fast ease-easing-standard [@media(hover:hover)]:hover:text-text-primary motion-reduce:transition-none"
                      href={routes.legals.privacy}
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      {children}
                    </a>
                  ),
                  terms_link: ({ children }) => (
                    <a
                      className="whitespace-nowrap underline underline-offset-2 transition-colors duration-fast ease-easing-standard [@media(hover:hover)]:hover:text-text-primary motion-reduce:transition-none"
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
            </span>
          }
          onCheckedChange={setAgreementAccepted}
          required
        />
        <p className="mt-dimension-2 pl-dimension-7 text-caption text-text-tertiary leading-relaxed">
          {m.auth_privacy_summary()}
        </p>
      </Box>
      {authenticationProviders.map(({ id, Icon, label }) => (
        <Button
          className="justify-center"
          key={id}
          disabled={!agreementAccepted || isDevLoginPending || pendingProvider !== null}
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
