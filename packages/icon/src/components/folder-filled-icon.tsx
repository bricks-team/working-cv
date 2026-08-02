import Icon from "../icon";
import type { IconProps } from "../types";

export const FolderFilledIcon = (props: IconProps) => (
  <Icon {...props}>
    <svg aria-hidden="true" fill="currentColor" viewBox="0 0 24 24">
      <path d="M9 3a1 1 0 0 1 .708.293L12.414 6H19a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3h4Z" />
    </svg>
  </Icon>
);

FolderFilledIcon.displayName = "FolderFilledIcon";
