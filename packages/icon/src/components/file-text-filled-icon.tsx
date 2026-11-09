import Icon from "../icon";
import type { IconProps } from "../types";

export const FileTextFilledIcon = (props: IconProps) => (
  <Icon {...props}>
    <svg aria-hidden="true" fill="currentColor" viewBox="0 0 24 24">
      <path
        fillRule="evenodd"
        d="M6 2a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9h-5a2 2 0 0 1-2-2V2H6zm2 9a1 1 0 1 0 0 2h8a1 1 0 1 0 0-2H8zm0 4a1 1 0 1 0 0 2h8a1 1 0 1 0 0-2H8z"
        clipRule="evenodd"
      />
      <path d="M15 2.586V7h4.414L15 2.586z" />
    </svg>
  </Icon>
);

FileTextFilledIcon.displayName = "FileTextFilledIcon";
