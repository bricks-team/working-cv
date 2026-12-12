import { type ClassValue, clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      spacing: [
        "global-gutter",
        "component",
        "between-text",
        "between-chips",
        (value: string) =>
          value.startsWith("dimension-") ||
          value.startsWith("control-height-") ||
          value.startsWith("component-icon-") ||
          value.startsWith("side-navigation-width-"),
      ],
      text: [
        "caption",
        "body-small",
        "body",
        "heading-small",
        "heading",
        "title",
        "label",
        "field",
      ],
    },
  },
});

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
