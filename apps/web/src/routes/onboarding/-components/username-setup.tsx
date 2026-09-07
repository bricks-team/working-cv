import { useForm } from "@tanstack/react-form";
import { Box, Button, Callout, Field, TextField, VStack } from "@working-cv/design-system";
import { WorkingCvWordmark } from "@working-cv/icon";
import { motion, useReducedMotion } from "motion/react";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { match } from "ts-pattern";
import { m } from "~/paraglide/messages";
import { routes } from "~/constants/routes";
import { FocusedPageShell } from "~/components/focused-page-shell";
import { fadeIn } from "~/lib/animations";
import { getUsernameError, normalizeUsername } from "~/lib/forms/validators";
import { authClient } from "~/lib/auth-client";

export function UsernameSetup() {
  const navigate = useNavigate();
  const reducedMotion = useReducedMotion() ?? false;
  const [isInteractive, setIsInteractive] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const usernameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setIsInteractive(true);
  }, []);

  useEffect(() => {
    if (isInteractive) usernameInputRef.current?.focus();
  }, [isInteractive]);

  const form = useForm({
    defaultValues: { username: "" },
    onSubmit: async ({ value }) => {
      setSubmitError(null);
      try {
        const { error } = await authClient.updateUser({
          username: normalizeUsername(value.username),
        });
        if (error) {
          setSubmitError(m.username_errors_failed());
          return;
        }
      } catch {
        setSubmitError(m.username_errors_failed());
        return;
      }
      await navigate({ replace: true, to: routes.dashboard });
    },
  });

  return (
    <FocusedPageShell aria-label={m.username_title()} contentSize="narrow">
      <VStack align="center" gap="x3">
        <motion.div {...fadeIn(0, reducedMotion)}>
          <WorkingCvWordmark className="h-5 w-auto" />
        </motion.div>
        <motion.h1
          className="mt-8 text-balance break-keep text-center font-semibold text-2xl text-text-primary"
          {...fadeIn(0.05, reducedMotion)}
        >
          {m.username_title()}
        </motion.h1>
      </VStack>

      <motion.form
        className="mt-8 rounded-container border border-border bg-background-layer-elevated p-dimension-5 shadow-sm"
        onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit();
        }}
        {...fadeIn(0.1, reducedMotion)}
      >
        <form.Field
          name="username"
          validators={{
            onChange: ({ value }) => {
              const error = getUsernameError(value);
              return error ? usernameErrorMessage(error) : undefined;
            },
            onSubmit: ({ value }) => {
              const error = getUsernameError(value);
              return error ? usernameErrorMessage(error) : undefined;
            },
          }}
        >
          {(field) => {
            const error = field.state.meta.errors[0];
            return (
              <Field.Root controlId="username" invalid={Boolean(error)} required>
                <Field.Header>
                  <Field.Label>{m.username_label()}</Field.Label>
                </Field.Header>
                <TextField
                  autoFocus
                  disabled={!isInteractive}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                  placeholder={m.username_placeholder()}
                  ref={usernameInputRef}
                  stretch
                  type="text"
                  value={field.state.value}
                />
                <Field.Footer>
                  {error ? (
                    <Field.Error>{error}</Field.Error>
                  ) : (
                    <Field.Description>
                      {m.username_url_hint({ username: field.state.value || "username" })}
                    </Field.Description>
                  )}
                </Field.Footer>
              </Field.Root>
            );
          }}
        </form.Field>
        <Box className="h-dimension-5" />
        {submitError ? (
          <Callout className="mb-dimension-3" tone="critical">
            {submitError}
          </Callout>
        ) : null}
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(loading) => (
            <Button
              className="w-full"
              disabled={!isInteractive || loading}
              loading={loading}
              size="large"
              type="submit"
            >
              {loading ? m.username_saving() : m.username_continue()}
            </Button>
          )}
        </form.Subscribe>
      </motion.form>
    </FocusedPageShell>
  );
}

function usernameErrorMessage(error: ReturnType<typeof getUsernameError>) {
  return match(error)
    .with("invalidChars", () => m.username_errors_invalid_chars())
    .with("minLength", () => m.username_errors_min_length())
    .with("required", () => m.username_errors_required())
    .with("reserved", () => m.username_errors_reserved())
    .with(undefined, () => undefined)
    .exhaustive();
}
