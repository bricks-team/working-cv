import { cn } from "@working-cv/design-system";
import { createCvAppearancePalette } from "~/lib/cv-appearance";
import { cvMarkdownTypography } from "~/lib/cv-markdown-typography";
import { m } from "~/paraglide/messages";

interface CvThemePreviewProps {
  readonly backgroundColor: string;
  readonly borderColor?: string;
  readonly className?: string;
  readonly compact?: boolean;
  readonly headline?: string;
  readonly label: string;
  readonly name?: string;
  readonly subtleSurfaceColor?: string;
}

export function CvThemePreview({
  backgroundColor,
  borderColor,
  className,
  compact = false,
  headline,
  label,
  name,
  subtleSurfaceColor,
}: CvThemePreviewProps) {
  const palette = createCvAppearancePalette(backgroundColor);
  const style = {
    backgroundColor,
    borderColor: borderColor ?? palette.borderColor,
    color: palette.primaryTextColor,
  };

  if (compact) {
    return (
      <span
        aria-hidden="true"
        className={cn(
          "flex aspect-[1.5] min-h-dimension-16 w-full flex-col gap-dimension-1-5 overflow-hidden rounded-control-small border p-dimension-2",
          className,
        )}
        style={style}
      >
        <span className="text-heading font-semibold leading-none">Aa</span>
        <span
          className="mt-auto h-px w-full shrink-0"
          style={{ backgroundColor: style.borderColor }}
        />
        <span
          className="h-dimension-0-5 w-4/5 shrink-0"
          style={{ backgroundColor: palette.secondaryTextColor }}
        />
        <span
          className="h-dimension-0-5 w-3/5 shrink-0"
          style={{ backgroundColor: palette.tertiaryTextColor }}
        />
      </span>
    );
  }

  return (
    <figure
      aria-label={label}
      className={cn("min-w-0 rounded-container border p-dimension-6", className)}
      style={style}
    >
      <figcaption className="sr-only">{label}</figcaption>
      <p className="break-words text-title font-semibold">
        {name || m.profile_form_theme_sample_name()}
      </p>
      <p
        className="mt-dimension-1 break-words text-body-small"
        style={{ color: palette.secondaryTextColor }}
      >
        {headline || m.profile_form_theme_sample_headline()}
      </p>
      <div
        className="mt-dimension-6 border-t pt-dimension-4"
        style={{ borderColor: style.borderColor }}
      >
        <p className="text-body-small font-semibold">{m.cv_experience()}</p>
        <p className="mt-dimension-3 text-base font-semibold">
          {m.profile_form_theme_sample_role()}
        </p>
        <p className="mt-dimension-1 text-caption" style={{ color: palette.tertiaryTextColor }}>
          2023–2026
        </p>
        <p
          className="mt-dimension-3 text-body-small"
          style={{
            lineHeight: cvMarkdownTypography.body.lineHeight / cvMarkdownTypography.body.fontSize,
          }}
        >
          {m.profile_form_theme_sample_description()}
        </p>
      </div>
      <span
        className="mt-dimension-5 inline-flex rounded-control-small px-dimension-2 py-dimension-1 text-caption"
        style={{ backgroundColor: subtleSurfaceColor ?? palette.subtleSurfaceColor }}
      >
        {m.profile_form_theme_sample_tag()}
      </span>
    </figure>
  );
}
