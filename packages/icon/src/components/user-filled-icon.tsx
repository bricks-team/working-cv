import Icon from "../icon";
import type { IconProps } from "../types";

export const UserFilledIcon = (props: IconProps) => (
  <Icon {...props}>
    <svg aria-hidden="true" fill="currentColor" viewBox="0 0 24 24">
      <path d="M12 2a5 5 0 1 1-5 5l.005-.217A5 5 0 0 1 12 2Z" />
      <path d="M14 14a5 5 0 0 1 5 5v1a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-1a5 5 0 0 1 5-5h4Z" />
    </svg>
  </Icon>
);

UserFilledIcon.displayName = "UserFilledIcon";
