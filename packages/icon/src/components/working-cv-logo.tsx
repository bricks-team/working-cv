import type { SVGAttributes } from "react";

export const WorkingCvLogo = ({
  "aria-hidden": ariaHiddenProp,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  ...props
}: SVGAttributes<SVGElement>) => (
  <svg
    aria-hidden={ariaHiddenProp === undefined ? !(ariaLabel || ariaLabelledby) : ariaHiddenProp}
    aria-label={ariaLabel}
    aria-labelledby={ariaLabelledby}
    height="32"
    viewBox="0 0 32 32"
    width="32"
    xmlns="http://www.w3.org/2000/svg"
    {...props}
  >
    <rect fill="#111111" height="31" rx="8.5" stroke="#303030" width="31" x="0.5" y="0.5" />
    <path
      d="M6.75 8.5 10 23.5 16 10.5 22 23.5 25.25 8.5"
      fill="none"
      stroke="#ffffff"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="3"
    />
  </svg>
);

WorkingCvLogo.displayName = "WorkingCvLogo";
