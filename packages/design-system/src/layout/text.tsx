import type { ElementType } from "react";
import type { PolymorphicProps } from "../primitives/render";
import { renderElement } from "../primitives/render";

export type TextSize = "caption" | "body-small" | "body" | "heading-small" | "heading" | "title";
export type TextWeight = "regular" | "medium" | "semibold" | "bold";
export type TextLineHeight = "tight" | "normal" | "relaxed";

interface TextOwnProps {
  lineHeight?: TextLineHeight;
  size?: TextSize;
  weight?: TextWeight;
}

export type TextProps<Element extends ElementType = "span"> = PolymorphicProps<
  "span",
  TextOwnProps,
  Element
>;

export function Text<Element extends ElementType = "span">({
  as,
  lineHeight = "normal",
  size = "body",
  style,
  weight = "regular",
  ...props
}: TextProps<Element>) {
  return renderElement("span", as, {
    ...props,
    style: {
      fontFamily: "var(--font-family-sans)",
      fontSize: `var(--font-size-${size})`,
      fontWeight: `var(--font-weight-${weight})`,
      lineHeight: `var(--line-height-${lineHeight})`,
      ...style,
    },
  });
}
