import { useForm } from "@tanstack/react-form";
import {
  Box,
  Button,
  Checkbox,
  Dialog,
  Field,
  Grid,
  Select,
  Textarea,
  TextField,
  VStack,
} from "@working-cv/design-system";
import { SelectorIcon } from "@working-cv/icon";
import { formatEmploymentType } from "~/lib/employment-type";
import {
  defaultEmploymentType,
  employmentTypes,
  type EmploymentType,
  type PositionData,
} from "~/lib/types";
import { useState } from "react";
import { m } from "~/paraglide/messages";
import { MonthRangeFields } from "./month-range-fields";
import { MarkdownFieldHeader } from "./markdown-field-header";
import { CompanyCombobox } from "./company-combobox";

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
      companyId: initial?.companyId,
      currentlyWorking: !initial?.endDate,
      endDate: initial?.endDate ?? "",
      employmentType: initial?.employmentType ?? defaultEmploymentType,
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
        employmentType: value.employmentType,
        highlights: value.highlightsText
          .split("\n")
          .map((item) => item.trim())
          .filter(Boolean),
        location: value.location || null,
        role: value.role,
        startDate: value.startDate,
        summary: value.summary || null,
      });
      if (!inDialog && !mode && saved !== false) form.reset();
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
      <Dialog.Body className={inDialog ? undefined : "overflow-visible p-0"}>
        <VStack className={inDialog ? undefined : "p-dimension-5"} gap="x5">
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
                  <CompanyCombobox
                    ariaDescribedBy="company-error"
                    ariaLabel={m.position_form_company()}
                    companyId={form.state.values.companyId}
                    invalid={field.state.meta.errors.length > 0}
                    onChange={(name, companyId) => {
                      field.handleChange(name);
                      form.setFieldValue("companyId", companyId);
                    }}
                    placeholder={m.position_form_company_placeholder()}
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

          <form.Field name="employmentType">
            {(field) => (
              <Field.Root controlId="employment-type">
                <Field.Label>{m.position_form_employment_type()}</Field.Label>
                <Select.Root
                  onValueChange={(value) => field.handleChange(value as EmploymentType)}
                  value={field.state.value}
                >
                  <Select.Trigger className="w-full">
                    <Select.Value>{formatEmploymentType(field.state.value)}</Select.Value>
                    <Select.Icon>
                      <SelectorIcon size={16} />
                    </Select.Icon>
                  </Select.Trigger>
                  <Select.Portal>
                    <Select.Positioner>
                      <Select.Popup>
                        <Select.List>
                          {employmentTypes.map((employmentType) => (
                            <Select.Item key={employmentType} value={employmentType}>
                              {formatEmploymentType(employmentType)}
                            </Select.Item>
                          ))}
                        </Select.List>
                      </Select.Popup>
                    </Select.Positioner>
                  </Select.Portal>
                </Select.Root>
              </Field.Root>
            )}
          </form.Field>

          <form.Subscribe
            selector={(state) => ({
              currentlyWorking: state.values.currentlyWorking,
              endDate: state.values.endDate,
              startDate: state.values.startDate,
            })}
          >
            {(values) => (
              <MonthRangeFields
                endDate={values.endDate}
                endDateDisabled={values.currentlyWorking}
                endDateLabel={m.position_form_end_date()}
                endDatePlaceholder={m.position_form_end_date_placeholder()}
                onEndDateChange={(value) => form.setFieldValue("endDate", value)}
                onStartDateChange={(value) => form.setFieldValue("startDate", value)}
                startDate={values.startDate}
                startDateLabel={m.position_form_start_date()}
                startDatePlaceholder={m.position_form_start_date_placeholder()}
              />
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
                <MarkdownFieldHeader label={m.position_form_summary()} />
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
      <Dialog.Footer>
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
      </Dialog.Footer>
    </Box>
  );
}
