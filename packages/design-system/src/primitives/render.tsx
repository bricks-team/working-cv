import type { ComponentPropsWithRef, ElementType } from "react";
import { createElement } from "react";

export type PolymorphicProps<
  DefaultElement extends ElementType,
  OwnProps,
  Element extends ElementType = DefaultElement,
> = OwnProps & {
  as?: Element;
} & Omit<ComponentPropsWithRef<NoInfer<Element>>, keyof OwnProps | "as">;

export function renderElement<Element extends ElementType>(
  defaultElement: ElementType,
  element: Element | undefined,
  props: object,
) {
  return createElement(element ?? defaultElement, props);
}
