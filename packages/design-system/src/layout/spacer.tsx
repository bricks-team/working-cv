import type { ElementType } from "react";
import type { PolymorphicProps } from "../primitives/render";
import { renderElement } from "../primitives/render";
import { dimension, type DimensionToken } from "./dimensions";

interface SpacerOwnProps {
  axis?: "horizontal" | "vertical";
  size: DimensionToken;
}

export type SpacerProps<Element extends ElementType = "div"> = PolymorphicProps<
  "div",
  SpacerOwnProps,
  Element
>;

export function Spacer<Element extends ElementType = "div">({
  as,
  axis = "vertical",
  size,
  style,
  ...props
}: SpacerProps<Element>) {
  return renderElement("div", as, {
    "aria-hidden": true,
    ...props,
    style: {
      flexShrink: 0,
      ...(axis === "horizontal" ? { width: dimension(size) } : { height: dimension(size) }),
      ...style,
    },
  });
}
