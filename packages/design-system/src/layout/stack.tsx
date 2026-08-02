import type { ElementType } from "react";
import { createElement } from "react";
import { Flex, type FlexProps } from "./flex";

export type StackProps<Element extends ElementType = "div"> = {
  as?: Element;
  direction?: "row" | "column";
} & Omit<FlexProps<Element>, "as" | "direction">;
export type HStackProps<Element extends ElementType = "div"> = {
  as?: Element;
} & Omit<StackProps<Element>, "as" | "direction">;
export type VStackProps<Element extends ElementType = "div"> = HStackProps<Element>;

export function Stack<Element extends ElementType = "div">({
  direction = "column",
  ...props
}: StackProps<Element>) {
  return createElement(Flex<Element>, { ...props, direction } as FlexProps<Element>);
}

export function HStack<Element extends ElementType = "div">(props: HStackProps<Element>) {
  return createElement(Flex<Element>, { ...props, direction: "row" } as FlexProps<Element>);
}

export function VStack<Element extends ElementType = "div">(props: VStackProps<Element>) {
  return createElement(Flex<Element>, { ...props, direction: "column" } as FlexProps<Element>);
}
