"use client";

import { useForm } from "@tanstack/react-form";
import { Button, Field, Spacer, TextField } from "@working-cv/design-system";
import { motion, useReducedMotion } from "motion/react";
import { useNavigate } from "@tanstack/react-router";
import { useTranslations } from "~/lib/i18n";
import { routes } from "~/constants/routes";
import { FocusedPageShell } from "~/components/focused-page-shell";
import { fadeIn } from "~/lib/animations";
import { getUsernameError, normalizeUsername } from "~/lib/forms/validators";
import { authClient } from "~/lib/auth-client";

export function UsernameSetup() {
  const t = useTranslations("username");
  const navigate = useNavigate();
  const reducedMotion = useReducedMotion() ?? false;
  const form = useForm({
    defaultValues: { username: "" },
    onSubmit: async ({ value }) => {
      try {
        const { error } = await authClient.updateUser({
          username: normalizeUsername(value.username),
        });
        if (error) throw new Error(error.message ?? t("errors.failed"));
        await navigate({ replace: true, to: routes.dashboard });
      } catch {
        throw new Error(t("errors.failed"));
      }
    },
  });

  return (
    <FocusedPageShell aria-label={t("title")} contentSize="narrow">
      <motion.h1 className="text-center font-semibold text-xl" {...fadeIn(0, reducedMotion)}>
        {t("title")}
      </motion.h1>
      <Spacer size="x3" />
      <motion.p
        className="text-balance break-keep text-center text-base text-text-secondary"
        {...fadeIn(0.1, reducedMotion)}
      >
        {t("description")}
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
              return error ? t(`errors.${error}`) : undefined;
            },
            onSubmit: ({ value }) => {
              const error = getUsernameError(value);
              return error ? t(`errors.${error}`) : undefined;
            },
          }}
        >
          {(field) => {
            const error = field.state.meta.errors[0];
            return (
              <Field.Root controlId="username" invalid={Boolean(error)} required>
                <Field.Header>
                  <Field.Label>{t("label")}</Field.Label>
                </Field.Header>
                <TextField
                  autoFocus
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                  placeholder={t("placeholder")}
                  stretch
                  type="text"
                  value={field.state.value}
                />
                <Field.Footer>
                  {error ? (
                    <Field.Error>{error}</Field.Error>
                  ) : (
                    <Field.Description>
                      {t("urlHint", { username: field.state.value || "username" })}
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
              {loading ? t("saving") : t("continue")}
            </Button>
          )}
        </form.Subscribe>
      </motion.form>
    </FocusedPageShell>
  );
}
