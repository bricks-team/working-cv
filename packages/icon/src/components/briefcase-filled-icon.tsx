import Icon from "../icon";
import type { IconProps } from "../types";

export const BriefcaseFilledIcon = (props: IconProps) => (
  <Icon {...props}>
    <svg aria-hidden="true" fill="currentColor" viewBox="0 0 24 24">
      <path d="M22 13.478V18a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3v-4.522l.553.277a21 21 0 0 0 18.897-.002l.55-.275ZM14 2a3 3 0 0 1 3 3v1h2a3 3 0 0 1 3 3v2.242l-1.447.724a19 19 0 0 1-16.726.186l-.647-.32L2 11.242V9a3 3 0 0 1 3-3h2V5a3 3 0 0 1 3-3h4Zm-2 8a1 1 0 0 0-1 1 1 1 0 1 0 2 .01c0-.562-.448-1.01-1-1.01Zm2-6h-4a1 1 0 0 0-1 1v1h6V5a1 1 0 0 0-1-1Z" />
    </svg>
  </Icon>
);

BriefcaseFilledIcon.displayName = "BriefcaseFilledIcon";
