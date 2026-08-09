import { m } from "~/paraglide/messages";
import type { Locale } from "~/paraglide/runtime";

export function formatCvDuration(months: number, locale?: Locale) {
  if (!Number.isInteger(months) || months <= 0) return null;

  const years = Math.floor(months / 12);
  const remainingMonths = months % 12;
  const options = locale ? { locale } : undefined;

  if (years === 0) return m.cv_duration_months({ months }, options);
  if (remainingMonths === 0) return m.cv_duration_years({ years }, options);
  return m.cv_duration_years_months({ months: remainingMonths, years }, options);
}
