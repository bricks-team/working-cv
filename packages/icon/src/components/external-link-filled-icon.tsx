import Icon from "../icon";
import type { IconProps } from "../types";

export const ExternalLinkFilledIcon = (props: IconProps) => (
  <Icon {...props}>
    <svg aria-hidden="true" fill="currentColor" viewBox="0 0 24 24">
      <path d="M12 5a1 1 0 1 1 0 2H6a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-6a1 1 0 1 1 2 0v6a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3h6Zm3-2h5a1 1 0 0 1 1 1v5a1 1 0 1 1-2 0V6.414l-7.293 7.293a1 1 0 0 1-1.414-1.414L17.584 5H15a1 1 0 1 1 0-2Z" />
    </svg>
  </Icon>
);

ExternalLinkFilledIcon.displayName = "ExternalLinkFilledIcon";
