import type { ElementType } from "react";
import type { PolymorphicProps } from "../primitives/render";
import { renderElement } from "../primitives/render";

const fontSizes = {
  caption: "var(--font-size-caption)",
  "body-small": "var(--font-size-body-small)",
  body: "var(--font-size-body)",
  "heading-small": "var(--font-size-heading-small)",
  heading: "var(--font-size-heading)",
  title: "var(--font-size-title)",
};

const fontWeights = {
  regular: "var(--font-weight-regular)",
  medium: "var(--font-weight-medium)",
  semibold: "var(--font-weight-semibold)",
  bold: "var(--font-weight-bold)",
};

const lineHeights = {
  tight: "var(--line-height-tight)",
  normal: "var(--line-height-normal)",
  relaxed: "var(--line-height-relaxed)",
};

export type TextSize = keyof typeof fontSizes;
export type TextWeight = keyof typeof fontWeights;
export type TextLineHeight = keyof typeof lineHeights;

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
      fontSize: fontSizes[size],
      fontWeight: fontWeights[weight],
      lineHeight: lineHeights[lineHeight],
      ...style,
    },
  });
}
