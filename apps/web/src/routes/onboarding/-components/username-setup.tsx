import { useForm } from "@tanstack/react-form";
import { Button, Field, Spacer, TextField } from "@working-cv/design-system";
import { motion, useReducedMotion } from "motion/react";
import { useNavigate } from "@tanstack/react-router";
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
  const form = useForm({
    defaultValues: { username: "" },
    onSubmit: async ({ value }) => {
      try {
        const { error } = await authClient.updateUser({
          username: normalizeUsername(value.username),
        });
        if (error) throw new Error(error.message ?? m.username_errors_failed());
        await navigate({ replace: true, to: routes.dashboard });
      } catch {
        throw new Error(m.username_errors_failed());
      }
    },
  });

  return (
    <FocusedPageShell aria-label={m.username_title()} contentSize="narrow">
      <motion.h1 className="text-center font-semibold text-xl" {...fadeIn(0, reducedMotion)}>
        {m.username_title()}
      </motion.h1>
      <Spacer size="x3" />
      <motion.p
        className="text-balance break-keep text-center text-base text-text-secondary"
        {...fadeIn(0.1, reducedMotion)}
      >
        {m.username_description()}
      </motion.p>

      <Spacer size="x8" />

      <motion.form
        onSubmit={(event) => {
          event.preventDefault();
          void form.handleSubmit();
        }}
        {...fadeIn(0.2, reducedMotion)}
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
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                  placeholder={m.username_placeholder()}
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
        <Spacer size="x8" />
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(loading) => (
            <Button
              className="w-full"
              disabled={loading}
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
