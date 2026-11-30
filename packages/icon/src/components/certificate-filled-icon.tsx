import Icon from "../icon";
import type { IconProps } from "../types";

export const CertificateFilledIcon = (props: IconProps) => (
  <Icon {...props}>
    <svg aria-hidden="true" fill="currentColor" viewBox="0 0 24 24">
      <path
        fillRule="evenodd"
        d="M5 4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2H5Zm7 4a1 1 0 1 0 0 2h5a1 1 0 1 0 0-2h-5Zm0 5a1 1 0 1 0 0 2h4a1 1 0 1 0 0-2h-4Zm-4.23 1.7 2.5-3a1 1 0 1 0-1.54-1.28l-1.8 2.16-.72-.72a1 1 0 1 0-1.42 1.42l1.5 1.5a1 1 0 0 0 1.48-.08Z"
      />
    </svg>
  </Icon>
);

CertificateFilledIcon.displayName = "CertificateFilledIcon";
