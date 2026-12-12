import type { CvAppearance } from "@working-cv/cv-document";
import { Button, Field, RadioGroup, TextField } from "@working-cv/design-system";
import { CheckIcon, PencilIcon } from "@working-cv/icon";
import { useId, useState } from "react";
import { CvThemePreview } from "~/components/cv-theme-preview";
import {
  cvAppearancePresets,
  normalizeCvAppearanceColor,
  type CvAppearancePreset,
} from "~/lib/cv-appearance";
import { m } from "~/paraglide/messages";

const appearancePresets = Object.entries(cvAppearancePresets) as ReadonlyArray<
  [CvAppearancePreset, string]
>;

function presetLabel(preset: CvAppearancePreset): string {
  switch (preset) {
    case "white":
      return m.profile_form_theme_preset_white();
    case "sand":
      return m.profile_form_theme_preset_sand();
    case "mist":
      return m.profile_form_theme_preset_mist();
    case "blush":
      return m.profile_form_theme_preset_blush();
    case "sage":
      return m.profile_form_theme_preset_sage();
    case "lavender":
      return m.profile_form_theme_preset_lavender();
    case "midnight":
      return m.profile_form_theme_preset_midnight();
  }
}

interface ThemeSettingsProps {
  readonly appearance: CvAppearance;
  readonly disabled: boolean;
  readonly headline?: string;
  readonly name?: string;
  readonly onChange: (appearance: CvAppearance) => Promise<boolean | void>;
  readonly saving: boolean;
}

export function ThemeSettings({
  appearance,
  disabled,
  headline,
  name,
  onChange,
  saving,
}: ThemeSettingsProps) {
  const colorFieldId = useId();
  const customPanelId = useId();
  const [draftColor, setDraftColor] = useState<string | null>(null);
  const [customOpen, setCustomOpen] = useState(false);
  const [touched, setTouched] = useState(false);
  const savedColor = normalizeCvAppearanceColor(appearance.backgroundColor);
  const draft = draftColor ?? savedColor;
  const color = normalizeCvAppearanceColor(draft.trim().replace(/^#?/, "#"));
  const valid = /^#[0-9A-F]{6}$/.test(color);
  const previewColor = valid ? color : savedColor;
  const canApply = valid && color !== savedColor && !disabled && !saving;

  async function apply() {
    if (!canApply) return;
    if ((await onChange({ backgroundColor: color })) !== false) setDraftColor(null);
  }

  return (
    <fieldset className="@container min-w-0 space-y-dimension-5" disabled={disabled || saving}>
      <legend className="sr-only">{m.profile_form_theme_settings()}</legend>
      <div className="flex flex-wrap items-center justify-between gap-dimension-3">
        <div className="min-w-0 flex-1 basis-40 space-y-dimension-1 wrap-anywhere">
          <p className="font-medium text-label">{m.profile_form_theme_presets()}</p>
          <p className="text-body-small text-foreground-muted">
            {m.profile_form_theme_description()}
          </p>
        </div>
        <Button
          className="ml-auto"
          disabled={!canApply}
          loading={saving}
          onClick={() => void apply()}
          type="button"
        >
          {m.profile_form_theme_apply_color()}
        </Button>
      </div>
      <div className="flex flex-col items-end gap-dimension-3 @min-[42rem]:flex-row @min-[42rem]:items-center">
        <RadioGroup.Root
          aria-label={m.profile_form_theme_presets()}
          className="grid w-full min-w-0 grid-cols-3 gap-dimension-2 @min-[18rem]:grid-cols-4 @min-[34rem]:grid-cols-7 @min-[42rem]:flex-1"
          disabled={disabled || saving}
          onValueChange={(value) => {
            if (typeof value === "string") setDraftColor(value);
          }}
          value={valid ? color : ""}
        >
          {appearancePresets.map(([preset, backgroundColor]) => (
            <RadioGroup.Item
              className="relative min-w-0 items-start rounded-control-small border border-stroke-neutral p-dimension-1 text-center transition-colors duration-fast hover:bg-background-neutral-weak-hover has-[[data-checked]]:border-border-brand has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-focus-ring-color has-[:focus-visible]:outline-offset-2 motion-reduce:transition-none [&>[role=radio]]:sr-only"
              key={preset}
              label={
                <span className="block w-full min-w-0">
                  <span
                    aria-hidden="true"
                    className="flex h-dimension-8 items-center justify-end rounded-control-small border border-stroke-neutral px-dimension-1 @min-[42rem]:h-dimension-12"
                    style={{ backgroundColor }}
                  >
                    {valid && color === backgroundColor ? (
                      <span className="flex size-dimension-5 shrink-0 items-center justify-center rounded-pill bg-background-brand text-foreground-on-brand">
                        <CheckIcon size={14} />
                      </span>
                    ) : null}
                  </span>
                  <span className="mt-dimension-1 block text-caption wrap-anywhere">
                    {presetLabel(preset)}
                  </span>
                </span>
              }
              value={backgroundColor}
            />
          ))}
        </RadioGroup.Root>
        <Button
          aria-controls={customPanelId}
          aria-expanded={customOpen}
          onClick={() => {
            if (customOpen && !valid) setDraftColor(null);
            setTouched(false);
            setCustomOpen(!customOpen);
          }}
          prefix={<PencilIcon />}
          type="button"
          variant="secondary"
        >
          {m.profile_form_theme_custom_color()}
        </Button>
      </div>
      <div hidden={!customOpen} id={customPanelId}>
        {customOpen ? (
          <Field.Root controlId={colorFieldId} invalid={touched && !valid}>
            <Field.Label>{m.profile_form_theme_hex_color()}</Field.Label>
            <div className="flex items-center gap-dimension-2">
              <input
                aria-label={m.profile_form_theme_custom_color()}
                className="size-dimension-10 shrink-0 cursor-pointer rounded-control-small border border-stroke-control bg-background-layer p-dimension-1 outline-offset-[var(--focus-ring-width)] focus-visible:outline-2 focus-visible:outline-focus-ring-color disabled:cursor-not-allowed disabled:opacity-40"
                onChange={(event) => setDraftColor(event.target.value)}
                type="color"
                value={previewColor}
              />
              <TextField
                aria-label={m.profile_form_theme_hex_color()}
                autoCapitalize="characters"
                autoComplete="off"
                className="min-w-0 max-w-40 flex-1 font-mono"
                maxLength={7}
                onBlur={() => setTouched(true)}
                onChange={(event) => setDraftColor(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    setTouched(true);
                    void apply();
                  }
                }}
                spellCheck={false}
                value={draft}
              />
            </div>
            <Field.Error>{m.profile_form_theme_invalid_color()}</Field.Error>
          </Field.Root>
        ) : null}
      </div>
      <CvThemePreview
        backgroundColor={previewColor}
        className="@min-[42rem]:min-h-96 @min-[42rem]:p-dimension-8"
        headline={headline}
        label={m.profile_form_theme_preview()}
        name={name}
      />
    </fieldset>
  );
}
