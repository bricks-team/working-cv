import { useForm } from "@tanstack/react-form";
import {
  Box,
  Button,
  Checkbox,
  Dialog,
  Field,
  Grid,
  HStack,
  MonthPicker,
  Textarea,
  TextField,
  VStack,
} from "@working-cv/design-system";
import { SelectorIcon } from "@working-cv/icon";
import { format, parse } from "date-fns";
import type { ComponentProps } from "react";
import type { PositionData } from "~/lib/types";
import { useState } from "react";
import { m } from "~/paraglide/messages";

const DATE_FMT = "yyyy-MM";
const DATE_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

function parseDate(value: string): Date | null {
  if (!(value && DATE_RE.test(value))) return null;
  const date = parse(value, DATE_FMT, new Date());
  return Number.isNaN(date.getTime()) ? null : date;
}

function DateTrigger(props: ComponentProps<typeof Button>) {
  return (
    <Button
      className="w-full justify-start"
      prefix={<SelectorIcon />}
      type="button"
      variant="outline"
      {...props}
    />
  );
}

interface PositionFormProps {
  readonly inDialog?: boolean;
  initial?: PositionData;
  mode?: "edit";
  onCancel?: () => void;
  onSave: (data: Omit<PositionData, "id">) => Promise<boolean | void>;
}

export function PositionForm({
  inDialog = false,
  initial,
  mode,
  onCancel,
  onSave,
}: PositionFormProps) {
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const form = useForm({
    defaultValues: {
      company: initial?.company ?? "",
      companyId: initial?.companyId ?? null,
      currentlyWorking: !initial?.endDate,
      endDate: initial?.endDate ?? "",
      highlightsText: (initial?.highlights ?? []).join("\n"),
      location: initial?.location ?? "",
      role: initial?.role ?? "",
      startDate: initial?.startDate ?? "",
      summary: initial?.summary ?? "",
    },
    onSubmit: async ({ value }) => {
      const saved = await onSave({
        company: value.company,
        companyId: value.companyId,
        endDate: value.currentlyWorking ? null : value.endDate || null,
        highlights: value.highlightsText
          .split("\n")
          .map((item) => item.trim())
          .filter(Boolean),
        location: value.location || null,
        role: value.role,
        startDate: value.startDate,
        summary: value.summary || null,
      });
      if (!mode && saved !== false) form.reset();
    },
  });

  return (
    <Box
      aria-busy={form.state.isSubmitting || undefined}
      as="form"
      className={inDialog ? "flex min-h-0 flex-1 flex-col" : undefined}
      onSubmit={(event) => {
        event.preventDefault();
        setSubmitAttempted(true);
        void form.handleSubmit();
      }}
    >
      <Dialog.Body className={inDialog ? "p-0" : "overflow-visible p-0"}>
        <VStack className="p-dimension-5" gap="x5">
          <Grid className="sm:grid-cols-2" gap="x4">
            <form.Field
              name="company"
              validators={{
                onSubmit: ({ value }) =>
                  !value.trim() ? m.position_form_company_required() : undefined,
              }}
            >
              {(field) => (
                <Field.Root
                  controlId="company"
                  invalid={
                    field.state.meta.errors.length > 0 ||
                    (submitAttempted && !field.state.value.trim())
                  }
                  required
                >
                  <Field.Label>{m.position_form_company()}</Field.Label>
                  <TextField
                    aria-describedby="company-error"
                    aria-label={m.position_form_company()}
                    onChange={(event) => {
                      field.handleChange(event.target.value);
                      form.setFieldValue("companyId", null);
                    }}
                    placeholder={m.position_form_company_placeholder()}
                    stretch
                    standalone
                    type="text"
                    value={field.state.value}
                  />
                  <Field.Description className="sr-only" id="company-error">
                    {field.state.meta.errors[0] ?? m.position_form_company_required()}
                  </Field.Description>
                </Field.Root>
              )}
            </form.Field>
            <form.Field
              name="role"
              validators={{
                onSubmit: ({ value }) =>
                  !value.trim() ? m.position_form_role_required() : undefined,
              }}
            >
              {(field) => (
                <Field.Root
                  controlId="role"
                  invalid={
                    field.state.meta.errors.length > 0 ||
                    (submitAttempted && !field.state.value.trim())
                  }
                  required
                >
                  <Field.Label>{m.position_form_role()}</Field.Label>
                  <TextField
                    aria-describedby="role-error"
                    aria-label={m.position_form_role()}
                    onChange={(event) => field.handleChange(event.target.value)}
                    placeholder={m.position_form_role_placeholder()}
                    stretch
                    standalone
                    type="text"
                    value={field.state.value}
                  />
                  <Field.Description className="sr-only" id="role-error">
                    {field.state.meta.errors[0] ?? m.position_form_role_required()}
                  </Field.Description>
                </Field.Root>
              )}
            </form.Field>
          </Grid>

          <form.Subscribe
            selector={(state) => ({
              currentlyWorking: state.values.currentlyWorking,
              endDate: state.values.endDate,
              startDate: state.values.startDate,
            })}
          >
            {(values) => (
              <Grid className="sm:grid-cols-2" gap="x4">
                <MonthPicker
                  ariaLabel={m.position_form_start_date()}
                  onValueChange={(date) =>
                    form.setFieldValue("startDate", date ? format(date, DATE_FMT) : "")
                  }
                  trigger={
                    <DateTrigger
                      aria-label={`${m.position_form_start_date()} ${values.startDate || m.position_form_start_date_placeholder()}`}
                    >
                      {values.startDate || m.position_form_start_date_placeholder()}
                    </DateTrigger>
                  }
                  value={parseDate(values.startDate) ?? undefined}
                />
                <MonthPicker
                  ariaLabel={m.position_form_end_date()}
                  disabled={values.currentlyWorking}
                  onValueChange={(date) =>
                    form.setFieldValue("endDate", date ? format(date, DATE_FMT) : "")
                  }
                  trigger={
                    <DateTrigger
                      aria-label={`${m.position_form_end_date()} ${values.currentlyWorking ? m.position_form_end_date_placeholder() : values.endDate || m.position_form_end_date_placeholder()}`}
                      disabled={values.currentlyWorking}
                    >
                      {values.currentlyWorking
                        ? m.position_form_end_date_placeholder()
                        : values.endDate || m.position_form_end_date_placeholder()}
                    </DateTrigger>
                  }
                  value={
                    values.currentlyWorking ? undefined : (parseDate(values.endDate) ?? undefined)
                  }
                />
              </Grid>
            )}
          </form.Subscribe>

          <form.Field name="currentlyWorking">
            {(field) => (
              <Checkbox
                checked={field.state.value}
                id="currently-working"
                label={m.position_form_currently_working()}
                onCheckedChange={(checked) => {
                  field.handleChange(checked);
                  if (checked) form.setFieldValue("endDate", "");
                }}
              />
            )}
          </form.Field>

          <form.Field name="location">
            {(field) => (
              <Field.Root controlId="location">
                <Field.Label>{m.position_form_location()}</Field.Label>
                <TextField
                  onChange={(event) => field.handleChange(event.target.value)}
                  placeholder={m.position_form_location_placeholder()}
                  stretch
                  type="text"
                  value={field.state.value}
                />
              </Field.Root>
            )}
          </form.Field>
          <form.Field name="summary">
            {(field) => (
              <Field.Root controlId="summary">
                <Field.Label>{m.position_form_summary()}</Field.Label>
                <Textarea
                  onChange={(event) => field.handleChange(event.target.value)}
                  placeholder={m.position_form_summary_placeholder()}
                  rows={2}
                  stretch
                  value={field.state.value}
                />
              </Field.Root>
            )}
          </form.Field>
          <form.Field name="highlightsText">
            {(field) => (
              <Field.Root controlId="highlights">
                <Field.Label>{m.position_form_highlights()}</Field.Label>
                <Textarea
                  onChange={(event) => field.handleChange(event.target.value)}
                  placeholder={m.position_form_highlights_placeholder()}
                  rows={3}
                  stretch
                  value={field.state.value}
                />
              </Field.Root>
            )}
          </form.Field>
        </VStack>
      </Dialog.Body>
      <HStack
        align="center"
        className="border-border border-t bg-surface-subtle px-dimension-5 py-dimension-4"
        data-dialog-footer=""
        gap="x3"
        justify="end"
      >
        {mode === "edit" && onCancel ? (
          <Button
            disabled={form.state.isSubmitting}
            onClick={onCancel}
            type="button"
            variant="ghost"
          >
            {m.position_form_cancel()}
          </Button>
        ) : null}
        <Button loading={form.state.isSubmitting} type="submit">
          {mode === "edit" ? m.position_form_update_position() : m.position_form_add_position()}
        </Button>
      </HStack>
    </Box>
  );
}
