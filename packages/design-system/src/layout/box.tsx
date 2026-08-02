import type { ElementType } from "react";
import type { PolymorphicProps } from "../primitives/render";
import { renderElement } from "../primitives/render";

export type BoxProps<Element extends ElementType = "div"> = PolymorphicProps<
  "div",
  object,
  Element
>;

export function Box<Element extends ElementType = "div">({ as, ...props }: BoxProps<Element>) {
  return renderElement("div", as, props);
}
