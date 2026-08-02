import { Children, cloneElement, isValidElement } from "react";

import type { IconProps } from "./types";

const DEFAULT_ICON_SIZE = 16;

const Icon = ({ children, width, height, size = DEFAULT_ICON_SIZE, ...props }: IconProps) => {
  const child = Children.only(children);

  if (!isValidElement<IconProps>(child)) {
    return null;
  }

  return cloneElement(child, {
    width: width ?? size,
    height: height ?? size,
    "aria-hidden":
      props["aria-hidden"] === undefined
        ? !(props["aria-label"] || props["aria-labelledby"])
        : props["aria-hidden"],
    ...props,
  });
};

export default Icon;
