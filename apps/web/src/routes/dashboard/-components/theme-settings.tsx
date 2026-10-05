import type { CvAppearance } from "@working-cv/cv-document";
import {
  Button,
  Field,
  HelpBubble,
  IconButton,
  RadioGroup,
  TextField,
} from "@working-cv/design-system";
import { CircleQuestionMarkIcon } from "@working-cv/icon";
import { useEffect, useId, useState } from "react";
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
  readonly onChange: (appearance: CvAppearance) => void;
}

function CustomThemeColor({ appearance, disabled, onChange }: ThemeSettingsProps) {
  const id = useId();
  const savedColor = normalizeCvAppearanceColor(appearance.backgroundColor);
  const [draft, setDraft] = useState(savedColor);
  const [touched, setTouched] = useState(false);
  useEffect(() => {
    setDraft(savedColor);
    setTouched(false);
  }, [savedColor]);
  const color = normalizeCvAppearanceColor(draft.trim().replace(/^#?/, "#"));
  const valid = /^#[0-9A-F]{6}$/.test(color);
  const canApply = valid && color !== savedColor && !disabled;
  const apply = () => {
    if (canApply) onChange({ backgroundColor: color });
  };

  return (
    <Field.Root controlId={id} disabled={disabled} invalid={touched && !valid}>
      <Field.Label>{m.profile_form_theme_hex_color()}</Field.Label>
      <div className="flex flex-wrap items-center gap-dimension-2">
        <input
          aria-label={m.profile_form_theme_custom_color()}
          className="size-dimension-10 shrink-0 cursor-pointer rounded-control-small border border-stroke-control bg-background-layer p-dimension-1 outline-offset-focus-ring-width focus-visible:outline-2 focus-visible:outline-focus-ring-color disabled:cursor-not-allowed disabled:opacity-40"
          disabled={disabled}
          onChange={(event) =>
            onChange({ backgroundColor: normalizeCvAppearanceColor(event.target.value) })
          }
          type="color"
          value={appearance.backgroundColor}
        />
        <TextField
          aria-label={m.profile_form_theme_hex_color()}
          autoCapitalize="characters"
          autoComplete="off"
          className="min-w-0 flex-1 basis-28 font-mono"
          maxLength={7}
          onBlur={() => setTouched(true)}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              apply();
            }
          }}
          size="large"
          spellCheck={false}
          value={draft}
        />
        <Button disabled={!canApply} onClick={apply} size="large" type="button" variant="secondary">
          {m.profile_form_theme_apply_color()}
        </Button>
      </div>
      <Field.Error>{m.profile_form_theme_invalid_color()}</Field.Error>
    </Field.Root>
  );
}

export function ThemeSettings({
  appearance,
  disabled,
  headline,
  name,
  onChange,
}: ThemeSettingsProps) {
  const selectedPreset = appearancePresets.find(
    ([, color]) => color === normalizeCvAppearanceColor(appearance.backgroundColor),
  )?.[0];

  return (
    <fieldset className="@container min-w-0" disabled={disabled}>
      <legend className="sr-only">{m.profile_form_theme_settings()}</legend>
      <div className="grid items-start gap-dimension-8 @min-[42rem]:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-dimension-6">
          <div>
            <div className="mb-dimension-3 flex items-center gap-dimension-1">
              <p className="text-label font-medium">{m.profile_form_theme_presets()}</p>
              <HelpBubble.Root>
                <HelpBubble.Trigger
                  closeDelay={100}
                  delay={200}
                  openOnHover
                  render={
                    <IconButton
                      aria-label={m.profile_form_theme_help_label()}
                      icon={<CircleQuestionMarkIcon />}
                      size="xsmall"
                    />
                  }
                />
                <HelpBubble.Content>{m.profile_form_theme_description()}</HelpBubble.Content>
              </HelpBubble.Root>
            </div>
            <RadioGroup.Root
              aria-label={m.profile_form_theme_presets()}
              className="grid grid-cols-2 gap-dimension-3 @min-[22rem]:grid-cols-3"
              disabled={disabled}
              onValueChange={(value) =>
                onChange({ backgroundColor: cvAppearancePresets[value as CvAppearancePreset] })
              }
              value={selectedPreset ?? ""}
            >
              {appearancePresets.map(([preset, color]) => (
                <RadioGroup.Item
                  className="relative min-w-0 items-end rounded-container border border-stroke-neutral bg-background-layer p-dimension-2 transition-[border-color,background-color] duration-fast hover:bg-background-neutral-weak-hover has-[[data-checked]]:border-border-brand has-[[data-checked]]:bg-background-brand-subtle has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-focus-ring-color has-[:focus-visible]:outline-offset-2 motion-reduce:transition-none [&>[role=radio]]:absolute [&>[role=radio]]:end-dimension-2 [&>[role=radio]]:bottom-dimension-2"
                  key={preset}
                  label={
                    <span className="block w-full min-w-0">
                      <CvThemePreview backgroundColor={color} compact label={presetLabel(preset)} />
                      <span className="mt-dimension-2 block min-h-dimension-5 break-words pe-dimension-7 text-body-small">
                        {presetLabel(preset)}
                      </span>
                    </span>
                  }
                  value={preset}
                />
              ))}
            </RadioGroup.Root>
          </div>
          <CustomThemeColor appearance={appearance} disabled={disabled} onChange={onChange} />
        </div>
        <div className="min-w-0">
          <div className="mb-dimension-3 flex flex-wrap items-center justify-between gap-dimension-2">
            <p className="text-label font-medium">{m.profile_form_theme_preview()}</p>
            <span className="font-mono text-caption text-foreground-muted">
              {normalizeCvAppearanceColor(appearance.backgroundColor)}
            </span>
          </div>
          <CvThemePreview
            backgroundColor={appearance.backgroundColor}
            headline={headline}
            label={m.profile_form_theme_preview()}
            name={name}
          />
        </div>
      </div>
    </fieldset>
  );
}
