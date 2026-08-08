import { LogoDiscord, LogoGoogle, LogoLinkedin, LogoX } from "@working-cv/icon";
import { Button, Callout, Checkbox, VStack } from "@working-cv/design-system";
import { useEffect, useState } from "react";
import { ParaglideMessage } from "~/components/paraglide-message";
import { routes } from "~/constants/routes";
import { signIn } from "~/lib/auth-client";
import { requestBrowser } from "~/lib/browser-api/client";
import { m } from "~/paraglide/messages";

const providers = [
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
      <Checkbox
        checked={agreementAccepted}
        className="items-start text-left text-text-secondary text-xs leading-relaxed"
        label={
          <ParaglideMessage
            markup={{
              privacy_link: ({ children }) => (
                <a
                  className="underline underline-offset-2 transition-colors duration-fast ease-easing-standard hover:text-text-primary motion-reduce:transition-none"
                  href={routes.legals.privacy}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  {children}
                </a>
              ),
              terms_link: ({ children }) => (
                <a
                  className="underline underline-offset-2 transition-colors duration-fast ease-easing-standard hover:text-text-primary motion-reduce:transition-none"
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
        }
        onCheckedChange={setAgreementAccepted}
        required
      />
      <p className="pl-dimension-7 text-caption text-text-tertiary leading-relaxed">
        {m.auth_privacy_summary()}
      </p>
      {providers.map(({ id, Icon, label }) => (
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
