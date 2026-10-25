import type { SVGProps } from "react";

export type IconProps = {
  size?: number | string;
  width?: number | string;
  height?: number | string;
} & SVGProps<SVGSVGElement>;
