import { CloseIcon, SelectorIcon } from "@working-cv/icon";
import {
  Button,
  Checkbox,
  Field,
  Grid,
  HStack,
  IconButton,
  MonthPicker,
} from "@working-cv/design-system";
import {
  type EditableCvDateRange,
  formatPickerMonth,
  parsePickerMonth,
  type validateCvDateRange,
} from "~/lib/cv-date";
import { useId, useRef } from "react";
import { getLocale } from "~/paraglide/runtime";
import { m } from "~/paraglide/messages";

interface MonthFieldProps {
  readonly disabled?: boolean;
  readonly error?: string;
  readonly label: string;
  readonly maxDate?: string | null;
  readonly minDate?: string | null;
  readonly onChange: (value: string | null) => void;
  readonly placeholder?: string;
  readonly value: string | null;
}

export function MonthField({
  disabled,
  error,
  label,
  maxDate,
  minDate,
  onChange,
  placeholder,
  value,
}: MonthFieldProps) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <Field.Root controlId={id} disabled={disabled} invalid={Boolean(error)}>
      <Field.Label htmlFor={id}>{label}</Field.Label>
      <HStack align="center" gap="x1">
        <MonthPicker
          ariaLabel={label}
          className="min-w-0 flex-1"
          defaultViewDate={parsePickerMonth(placeholder)}
          disabled={disabled}
          labels={{
            monthWheel: m.date_picker_month(),
            toggle: m.date_picker_month_year(),
            yearWheel: m.date_picker_year(),
          }}
          locale={getLocale()}
          maxDate={parsePickerMonth(maxDate)}
          minDate={parsePickerMonth(minDate)}
          nextLabel={m.date_picker_next()}
          onValueChange={(date) => onChange(date ? formatPickerMonth(date) : null)}
          previousLabel={m.date_picker_previous()}
          trigger={
            <Button
              aria-describedby={error ? `${id}-error` : undefined}
              aria-invalid={Boolean(error)}
              aria-label={[label, value ?? placeholder].filter(Boolean).join(" ")}
              className="w-full tabular-nums"
              data-placeholder={!value && !disabled ? "" : undefined}
              disabled={disabled}
              id={id}
              ref={trigger}
              suffix={<SelectorIcon />}
              type="button"
              variant="control"
              weight="regular"
            >
              {value ?? placeholder ?? label}
            </Button>
          }
          value={parsePickerMonth(value)}
        />
        {value && !disabled ? (
          <IconButton
            aria-label={m.date_picker_clear({ label })}
            icon={<CloseIcon />}
            onClick={() => {
              onChange(null);
              trigger.current?.focus();
            }}
            type="button"
            variant="ghost"
          />
        ) : null}
      </HStack>
      {error ? <Field.Error id={`${id}-error`}>{error}</Field.Error> : null}
    </Field.Root>
  );
}

interface MonthRangeFieldsProps {
  readonly endDateLabel: string;
  readonly endDatePlaceholder: string;
  readonly error?: ReturnType<typeof validateCvDateRange>;
  readonly ongoingLabel?: string;
  readonly onChange: (value: EditableCvDateRange) => void;
  readonly startDateLabel: string;
  readonly startDatePlaceholder: string;
  readonly value: EditableCvDateRange;
}

export function MonthRangeFields({
  endDateLabel,
  endDatePlaceholder,
  error,
  ongoingLabel,
  onChange,
  startDateLabel,
  startDatePlaceholder,
  value,
}: MonthRangeFieldsProps) {
  let endError;
  if (error === "endMismatch") endError = m.date_picker_end_mismatch();
  if (error === "reversed") endError = m.date_picker_reversed();
  return (
    <>
      <Grid
        className="sm:grid-cols-[repeat(auto-fit,minmax(min(100%,--spacing(40)),1fr))]"
        gap="x4"
      >
        <MonthField
          error={error === "startRequired" ? m.date_picker_start_required() : undefined}
          label={startDateLabel}
          maxDate={value.endDate}
          onChange={(startDate) => onChange({ ...value, startDate })}
          placeholder={startDatePlaceholder}
          value={value.startDate}
        />
        <MonthField
          disabled={value.ongoing}
          error={endError}
          label={endDateLabel}
          minDate={value.startDate}
          onChange={(endDate) => onChange({ ...value, endDate })}
          placeholder={value.ongoing ? m.cv_present() : endDatePlaceholder}
          value={value.endDate}
        />
      </Grid>
      {ongoingLabel ? (
        <Checkbox
          checked={value.ongoing}
          label={ongoingLabel}
          onCheckedChange={(ongoing) => onChange({ ...value, ongoing, endDate: null })}
        />
      ) : null}
    </>
  );
}
