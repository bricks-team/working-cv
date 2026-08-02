import type { CSSProperties, ElementType } from "react";
import type { PolymorphicProps } from "../primitives/render";
import { renderElement } from "../primitives/render";
import { dimension, type DimensionToken } from "./dimensions";

export type FlexAlign = "start" | "center" | "end" | "baseline" | "stretch";
export type FlexDirection = "row" | "column" | "row-reverse" | "column-reverse";
export type FlexJustify = "start" | "center" | "end" | "between" | "around" | "evenly";
export type FlexWrap = "nowrap" | "wrap" | "wrap-reverse";

interface FlexOwnProps {
  align?: FlexAlign;
  direction?: FlexDirection;
  gap?: DimensionToken;
  inline?: boolean;
  justify?: FlexJustify;
  wrap?: FlexWrap;
}

export type FlexProps<Element extends ElementType = "div"> = PolymorphicProps<
  "div",
  FlexOwnProps,
  Element
>;

const alignItems: Record<FlexAlign, CSSProperties["alignItems"]> = {
  start: "flex-start",
  center: "center",
  end: "flex-end",
  baseline: "baseline",
  stretch: "stretch",
};

const justifyContent: Record<FlexJustify, CSSProperties["justifyContent"]> = {
  start: "flex-start",
  center: "center",
  end: "flex-end",
  between: "space-between",
  around: "space-around",
  evenly: "space-evenly",
};

export function Flex<Element extends ElementType = "div">({
  align,
  as,
  direction,
  gap,
  inline = false,
  justify,
  style,
  wrap,
  ...props
}: FlexProps<Element>) {
  return renderElement("div", as, {
    ...props,
    style: {
      display: inline ? "inline-flex" : "flex",
      ...(align && { alignItems: alignItems[align] }),
      ...(direction && { flexDirection: direction }),
      ...(gap && { gap: dimension(gap) }),
      ...(justify && { justifyContent: justifyContent[justify] }),
      ...(wrap && { flexWrap: wrap }),
      ...style,
    },
  });
}
