import Icon from "../icon";
import type { IconProps } from "../types";

export const CodeIcon = (props: IconProps) => (
  <Icon {...props}>
    <svg
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <path d="m8 7-5 5 5 5m8-10 5 5-5 5m-2-13-4 16" />
    </svg>
  </Icon>
);

CodeIcon.displayName = "CodeIcon";
