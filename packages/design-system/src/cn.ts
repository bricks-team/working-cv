import { type ClassValue, clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";
import { themeSpacing, themeText } from "./theme-class-groups.gen";

const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      spacing: [...themeSpacing],
      text: [...themeText],
    },
  },
});

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
