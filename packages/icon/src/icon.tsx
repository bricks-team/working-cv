import { cloneElement, type ReactElement } from "react";

import type { IconProps } from "./types";

const Icon = ({
  children,
  width,
  height,
  size = 16,
  ...props
}: IconProps & { children: ReactElement<IconProps> }) =>
  cloneElement(children, {
    ...props,
    width: width ?? size,
    height: height ?? size,
    "aria-hidden": props["aria-hidden"] ?? !(props["aria-label"] || props["aria-labelledby"]),
  });

export default Icon;
