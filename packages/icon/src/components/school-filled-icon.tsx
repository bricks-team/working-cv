import Icon from "../icon";
import type { IconProps } from "../types";

export const SchoolFilledIcon = (props: IconProps) => (
  <Icon {...props}>
    <svg aria-hidden="true" fill="currentColor" viewBox="0 0 24 24">
      <path d="M19 13.431V16c0 2.398-3.205 4-7 4s-7-1.602-7-4v-2.569l5.886 2.354a3 3 0 0 0 2.011.078l.217-.078L19 13.431Zm2-2.955l-8.629 3.452a1 1 0 0 1-.742 0l-10-4c-.839-.335-.839-1.521 0-1.856l10-4a1 1 0 0 1 .245-.064L12 4l.126.008a1 1 0 0 1 .245.064l10.032 4.013l.108.055l.099.068l.088.076l.075.082l.035.044l.073.115l.052.115l.034.102l.025.135l.006.058L23 15a1 1 0 0 1-2 0v-4.524Z" />
    </svg>
  </Icon>
);

SchoolFilledIcon.displayName = "SchoolFilledIcon";
