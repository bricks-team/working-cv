import { useHydrated } from "@tanstack/react-router";
import { Button, Callout, Checkbox, Text, VStack } from "@working-cv/design-system";
import { useState } from "react";
import { FocusedPageShell } from "~/components/focused-page-shell";
import { ParaglideMessage } from "~/components/paraglide-message";
import { routes } from "~/constants/routes";
import { requestBrowser } from "~/lib/browser-api/client";
import { m } from "~/paraglide/messages";
import { getLocale } from "~/paraglide/runtime";

export function LegalSetup() {
  const isInteractive = useHydrated();
  const [accepted, setAccepted] = useState(false);
  const [status, setStatus] = useState<"idle" | "submitting" | "error">("idle");
  const loading = status === "submitting";

  async function submit() {
    setStatus("submitting");
    try {
      await requestBrowser("/api/legal-acceptance", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          age14Confirmed: true,
          privacyAcknowledged: true,
          termsAccepted: true,
          locale: getLocale(),
        }),
      });
      window.location.reload();
    } catch {
      setStatus("error");
    }
  }
  return (
    <FocusedPageShell aria-label={m.legal_setup_title()} contentSize="narrow">
      <VStack gap="x4">
        <h1 className="text-title font-semibold text-text-primary">{m.legal_setup_title()}</h1>
        <Text>{m.legal_setup_description()}</Text>
        {status === "error" ? <Callout tone="critical">{m.auth_error()}</Callout> : null}
        <Checkbox
          className="mb-dimension-2 items-start"
          checked={accepted}
          disabled={!isInteractive || loading}
          label={
            <span className="text-body-small font-normal leading-5 wrap-anywhere">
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
            </span>
          }
          onCheckedChange={setAccepted}
          required
        />
        <Button
          disabled={!isInteractive || !accepted || loading}
          loading={loading}
          onClick={() => void submit()}
        >
          {m.username_continue()}
        </Button>
      </VStack>
    </FocusedPageShell>
  );
}
