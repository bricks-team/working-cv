import Icon from "../icon";
import type { IconProps } from "../types";

export const CircleQuestionMarkIcon = (props: IconProps) => (
  <Icon {...props}>
    <svg
      aria-hidden="true"
      fill="none"
      height="24"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
      viewBox="0 0 24 24"
      width="24"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0" />
      <path d="M9.5 9a2.5 2.5 0 0 1 5 0c0 1.5 -2.5 2 -2.5 3" />
      <path d="M12 16v.01" />
    </svg>
  </Icon>
);

CircleQuestionMarkIcon.displayName = "CircleQuestionMarkIcon";
